export default async function ProfilePage({ params }: PageProps<"/[username]">) {
  const { username } = await params;

  return (
    <main className="mx-auto max-w-3xl px-5 py-16">
      <h1 className="type-title">@{username}</h1>
    </main>
  );
}
