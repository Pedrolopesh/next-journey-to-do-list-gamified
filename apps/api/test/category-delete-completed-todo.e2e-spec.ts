import { afterAll, beforeAll, describe, expect, it } from 'vitest';

import {
  bearer,
  check,
  createItem,
  createTestApp,
  firstCategoryId,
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

  it('deletes without moveTo when the only items are completed to-dos', async () => {
    reset();
    const auth = await registerUser(ctx);
    const categoryId = await firstCategoryId(ctx, auth.user.id);
    const todo = await createItem(ctx, auth, { type: 'todo', categoryId });
    await check(ctx, auth, todo.id).expect(200);

    const list = await ctx
      .http()
      .get('/v1/items?type=todo')
      .set('authorization', bearer(auth))
      .expect(200);
    expect(list.body).toHaveLength(0);

    await ctx
      .http()
      .delete(`/v1/categories/${categoryId}`)
      .set('authorization', bearer(auth))
      .expect(204);

    const categories = (
      await ctx.http().get('/v1/categories').set('authorization', bearer(auth)).expect(200)
    ).body;
    expect(categories).toHaveLength(4);
  });
});
