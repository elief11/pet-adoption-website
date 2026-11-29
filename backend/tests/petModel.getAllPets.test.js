// Unit tests for petModel.getAllPets (the public pet list) with a fake database:
// they check the SQL and the values sent to MySQL, so no MySQL server is needed.
jest.mock('../db', () => ({ query: jest.fn() }));

const pool = require('../db');
const petModel = require('../models/petModel');

beforeEach(() => {
    pool.query.mockReset();
    pool.query.mockResolvedValue([[{ pet_id: 3, name: 'Bella' }]]);
});

const lastCall = () => {
    const [sql, params] = pool.query.mock.calls[pool.query.mock.calls.length - 1];
    return { sql: sql.replace(/\s+/g, ' '), params };
};

describe('petModel.getAllPets - available pet listings (task 265)', () => {
    test('works with no filters at all and returns the rows', async () => {
        const pets = await petModel.getAllPets();
        expect(pets).toEqual([{ pet_id: 3, name: 'Bella' }]);
        expect(lastCall().params).toEqual([]);
    });

    test('?status=available lists only the adoptable pets (any letter case)', async () => {
        await petModel.getAllPets({ status: ' Available ' });
        const { sql, params } = lastCall();
        expect(sql).toMatch(/status = \?/);
        expect(params).toEqual(['available']);
    });

    test('an unknown status is ignored instead of returning nothing', async () => {
        await petModel.getAllPets({ status: 'sold' });
        const { sql, params } = lastCall();
        expect(sql).not.toMatch(/status = \?/);
        expect(params).toEqual([]);
    });

    test('limit and offset are numbers; offset only goes with a limit', async () => {
        await petModel.getAllPets({ limit: '10', offset: '20' });
        let { sql, params } = lastCall();
        expect(sql).toMatch(/LIMIT \? OFFSET \?/);
        expect(params).toEqual([10, 20]);

        await petModel.getAllPets({ offset: '20' });
        ({ sql, params } = lastCall());
        expect(sql).not.toMatch(/OFFSET/);
        expect(params).toEqual([]);
    });

    test('invalid limits are ignored (0, too large, not a number)', async () => {
        for (const limit of ['0', '1000', 'abc', '-5', '2.5']) {
            await petModel.getAllPets({ limit });
            expect(lastCall().sql).not.toMatch(/LIMIT/);
        }
    });
});
