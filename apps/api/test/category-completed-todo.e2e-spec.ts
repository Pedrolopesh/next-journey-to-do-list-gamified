import { afterAll, beforeAll, describe, expect, it } from 'vitest';

import {
  bearer,
  check,
  createItem,
  createTestApp,
  NOON_09,
  registerUser,
  type TestContext,
} from './helpers.js';

describe('deleting a category with only completed to-dos', () => {
  let ctx: TestContext;
  beforeAll(async () => {
    ctx = await createTestApp();
  });
  afterAll(async () => {
    await ctx.app.close();
  });
  const reset = (): void => ctx.clock.set(NOON_09);

  it('does not require moveTo when the only items are completed to-dos', async () => {
    reset();
    const auth = await registerUser(ctx);
    const categories = (
      await ctx.http().get('/v1/categories').set('authorization', bearer(auth)).expect(200)
    ).body as { id: string }[];
    const source = categories[0];
    expect(source).toBeDefined();

    const todo = await createItem(ctx, auth, {
      type: 'todo',
      categoryId: source.id,
      title: 'Finished task',
    });
    await check(ctx, auth, todo.id).expect(200);

    // A completed to-do leaves the list, so it is no longer an active item.
    const list = await ctx
      .http()
      .get('/v1/items?type=todo')
      .set('authorization', bearer(auth))
      .expect(200);
    expect(list.body.map((item: { id: string }) => item.id)).not.toContain(todo.id);

    await ctx
      .http()
      .delete(`/v1/categories/${source.id}`)
      .set('authorization', bearer(auth))
      .expect(204);

    const remaining = (
      await ctx.http().get('/v1/categories').set('authorization', bearer(auth)).expect(200)
    ).body as { id: string }[];
    expect(remaining.map((category) => category.id)).not.toContain(source.id);
  });
});
