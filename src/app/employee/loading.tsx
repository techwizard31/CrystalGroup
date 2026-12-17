import { Card, Skeleton } from "@/components/ui";

export default function EmployeeLoading() {
  return (
    <main className="mx-auto max-w-5xl px-6 py-8 space-y-8">
      <div className="flex items-center justify-between">
        <div className="space-y-2">
          <Skeleton className="h-3 w-48" />
          <Skeleton className="h-8 w-64" />
        </div>
        <Skeleton className="h-10 w-28 rounded-lg" />
      </div>

      <Card className="p-6 space-y-4">
        <div className="flex justify-between">
          <Skeleton className="h-6 w-40" />
          <Skeleton className="h-9 w-28 rounded-lg" />
        </div>
        <Skeleton className="h-24 w-full rounded-lg" />
        <Skeleton className="h-24 w-full rounded-lg" />
      </Card>

      <div className="space-y-4">
        <Skeleton className="h-6 w-48" />
        {[1, 2].map((i) => (
          <Card key={i} className="p-5 space-y-3 border border-white/5">
            <Skeleton className="h-5 w-36" />
            <Skeleton className="h-16 w-full" />
          </Card>
        ))}
      </div>
    </main>
  );
}