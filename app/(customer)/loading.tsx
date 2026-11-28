import { Container } from "@/components/ui";

/** Skeleton shown while a customer page loads its data. */
export default function Loading() {
  return (
    <div aria-busy="true" aria-label="טוען">
      <div className="border-b border-line/60 px-4 py-4">
        <div className="skeleton h-6 w-40" />
      </div>
      <Container className="space-y-5 py-5">
        <div className="skeleton h-16 w-full rounded-xl" />
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 6 }).map((_, i) => (
            <div key={i} className="card overflow-hidden">
              <div className="skeleton aspect-[16/11] w-full rounded-none" />
              <div className="space-y-2 p-4">
                <div className="skeleton h-5 w-2/3" />
                <div className="skeleton h-4 w-1/2" />
              </div>
            </div>
          ))}
        </div>
      </Container>
    </div>
  );
}
