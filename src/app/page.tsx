import { Button, Card, Chip } from "@heroui/react";

const stack = ["Next.js", "TypeScript", "Tailwind CSS", "HeroUI"];

export default function Home() {
  return (
    <main className="flex flex-1 items-center justify-center p-6">
      <Card className="w-full max-w-lg">
        <Card.Header>
          <Card.Title className="text-3xl font-semibold">Falak</Card.Title>
          <Card.Description>
            Project web dengan Next.js, TypeScript, Tailwind CSS &amp; HeroUI.
          </Card.Description>
        </Card.Header>
        <Card.Content className="flex flex-wrap gap-2">
          {stack.map((item) => (
            <Chip key={item}>{item}</Chip>
          ))}
        </Card.Content>
        <Card.Footer className="flex gap-2">
          <Button variant="primary">Mulai</Button>
          <Button variant="secondary">Dokumentasi</Button>
        </Card.Footer>
      </Card>
    </main>
  );
}
