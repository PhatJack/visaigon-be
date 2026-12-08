import { drizzle } from 'drizzle-orm/node-postgres';
import { TagsRepository } from './catalog.repository.js';

describe('TagsRepository.listRandomTags', () => {
  it('selects up to six tags at random without requiring restaurant links', () => {
    const repository = new TagsRepository(drizzle.mock());
    const query = repository.listRandomTags().toSQL();

    expect(query.sql).toMatch(/select "id", "label", "icon" from "catalog"/i);
    expect(query.sql).toMatch(/where "catalog"\."type" = \$1/i);
    expect(query.sql).toMatch(/order by random\(\) limit \$2/i);
    expect(query.params).toEqual(['TAG', 6]);
    expect(query.sql).not.toMatch(/restaurants|join|exists|count\(/i);
  });
});
