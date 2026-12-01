import { NextRequest } from "next/server";

const UPSTREAM_API_BASE = (
  process.env.NEXT_PUBLIC_KESTREL_API_URL?.trim() ||
  process.env.NEXT_PUBLIC_API_URL?.trim() ||
  "http://localhost:3000"
).replace(/\/+$/, "");

const FORWARDED_REQUEST_HEADERS = [
  "accept",
  "authorization",
  "cookie",
  "content-type",
  "idempotency-key",
  "x-api-key",
  "x-request-id",
  "x-workspace-id",
] as const;

const FORWARDED_RESPONSE_HEADERS = [
  "content-type",
  "retry-after",
  "x-ratelimit-limit",
  "x-ratelimit-remaining",
  "x-ratelimit-reset",
  "x-request-id",
] as const;

async function proxyToKestrelBackend(
  request: NextRequest,
  context: { params: Promise<{ path: string[] }> }
): Promise<Response> {
  const { path } = await context.params;
  const subPath = path.map((seg) => encodeURIComponent(seg)).join("/");
  const search = request.nextUrl.search || "";
  const upstreamUrl = `${UPSTREAM_API_BASE}/v1/${subPath}${search}`;

  const outboundHeaders = new Headers();
  for (const headerName of FORWARDED_REQUEST_HEADERS) {
    const val = request.headers.get(headerName);
    if (val !== null) {
      outboundHeaders.set(headerName, val);
    }
  }

  const method = request.method.toUpperCase();
  const hasBody = method !== "GET" && method !== "HEAD";
  const bodyBuffer = hasBody ? await request.arrayBuffer() : undefined;

  try {
    const upstreamResponse = await fetch(upstreamUrl, {
      method,
      headers: outboundHeaders,
      body:
        bodyBuffer && bodyBuffer.byteLength > 0 ? bodyBuffer : undefined,
      cache: "no-store",
      signal: AbortSignal.timeout(15_000),
    });

    const responseHeaders = new Headers();
    for (const headerName of FORWARDED_RESPONSE_HEADERS) {
      const val = upstreamResponse.headers.get(headerName);
      if (val !== null) {
        responseHeaders.set(headerName, val);
      }
    }

    // Relay session cookies (kmq_access / kmq_refresh) untouched. Note: via this
    // proxy they are scoped to the dashboard host; the browser client talks to
    // the API origin directly so web + dashboard share one cookie scope.
    for (const cookie of upstreamResponse.headers.getSetCookie()) {
      responseHeaders.append("set-cookie", cookie);
    }

    if (upstreamResponse.status === 204) {
      return new Response(null, {
        status: 204,
        headers: responseHeaders,
      });
    }

    const payloadBytes = await upstreamResponse.arrayBuffer();
    return new Response(payloadBytes, {
      status: upstreamResponse.status,
      headers: responseHeaders,
    });
  } catch {
    return new Response(
      JSON.stringify({
        type: "https://errors.kestrelmq.dev/backend-unreachable",
        title: "Control Plane API Unreachable",
        status: 503,
        detail: `Could not reach NestJS API at ${UPSTREAM_API_BASE}.`,
        instance: `/v1/${path.join("/")}`,
        timestamp: new Date().toISOString(),
      }),
      {
        status: 503,
        headers: {
          "Content-Type": "application/problem+json",
        },
      }
    );
  }
}

export async function GET(
  request: NextRequest,
  context: { params: Promise<{ path: string[] }> }
): Promise<Response> {
  return proxyToKestrelBackend(request, context);
}

export async function POST(
  request: NextRequest,
  context: { params: Promise<{ path: string[] }> }
): Promise<Response> {
  return proxyToKestrelBackend(request, context);
}

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ path: string[] }> }
): Promise<Response> {
  return proxyToKestrelBackend(request, context);
}

export async function PUT(
  request: NextRequest,
  context: { params: Promise<{ path: string[] }> }
): Promise<Response> {
  return proxyToKestrelBackend(request, context);
}

export async function DELETE(
  request: NextRequest,
  context: { params: Promise<{ path: string[] }> }
): Promise<Response> {
  return proxyToKestrelBackend(request, context);
}
