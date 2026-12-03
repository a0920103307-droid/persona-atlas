const SPACE_ID = 1;
const task = await taskSpace(SPACE_ID);
await task.finish({ keep: [] });
