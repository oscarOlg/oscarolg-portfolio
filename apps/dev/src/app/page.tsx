import { Button } from "@oscarolg/ui";

export default function Home() {
  return (
    <main className="mx-auto flex min-h-screen max-w-2xl flex-col items-start justify-center gap-6 px-4">
      <h1 className="text-4xl font-semibold tracking-tight">Oscar Olg — Software Engineer</h1>
      <p className="text-lg">Developer portfolio, coming soon.</p>
      <Button>Hello world</Button>
    </main>
  );
}
