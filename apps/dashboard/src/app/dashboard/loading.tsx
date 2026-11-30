export default function DashboardLoading() {
  return (
    <div className="flex flex-col gap-4">
      <div className="h-7 w-48 animate-pulse rounded-[8px] bg-[#18181B]" />
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {Array.from({ length: 4 }).map((_, idx) => (
          <div
            key={idx}
            className="h-[92px] animate-pulse rounded-[12px] border border-[#242429] bg-[#101012]"
          />
        ))}
      </div>
      <div className="h-[320px] animate-pulse rounded-[12px] border border-[#242429] bg-[#101012]" />
    </div>
  );
}
