# Locally served fonts

Geist (variable weight 100–900) and JetBrains Mono (100–800) retain the existing Latin font subsets and `font-display: swap`, without a build-time Google Fonts request. Other scripts fall back to the application's system font stack.

The WOFF2 files are unmodified Google Fonts Latin subsets, recovered from the existing Next.js development font cache. Upstream projects and licenses:

- Geist: https://github.com/vercel/geist-font — `Geist-OFL.txt`
- JetBrains Mono: https://github.com/JetBrains/JetBrainsMono — `JetBrainsMono-OFL.txt`

Both are distributed under the SIL Open Font License 1.1. Keep the license files alongside the font binaries.
