const spaces = (await listTaskSpaces()).filter((space) =>
  space.name.startsWith("AI 人際關係人格圖鑑｜MVP-A 本機驗證"),
);

for (const space of spaces) {
  const task = await taskSpace(space.id);
  await task.finish({ keep: [] });
}

console.log(JSON.stringify({ finished: spaces.map((space) => space.id) }));
