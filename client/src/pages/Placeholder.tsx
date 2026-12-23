// Teammates replace these with their real screens in App.tsx
export default function Placeholder({ title, owner }: { title: string; owner: string }) {
  return (
    <>
      <h2>{title}</h2>
      <p className="muted">This screen is not built yet. It belongs to the {owner} area.</p>
    </>
  );
}
