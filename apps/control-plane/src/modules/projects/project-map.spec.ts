import { databaseLinks } from './project-map';

describe('databaseLinks', () => {
  const databases = [
    { id: 'db-orders', containerName: 'sh-db-orders' },
    { id: 'db-cache', containerName: 'sh-db-cache' },
  ];

  it('links a service to the database its DB_HOST names', () => {
    expect(
      databaseLinks(
        [
          { serviceId: 'api', host: 'sh-db-orders' },
          { serviceId: 'worker', host: ' sh-db-orders\n' },
        ],
        databases,
      ),
    ).toEqual([
      { serviceId: 'api', databaseId: 'db-orders' },
      { serviceId: 'worker', databaseId: 'db-orders' },
    ]);
  });

  it('ignores hosts that are not a database of this project', () => {
    expect(
      databaseLinks(
        [
          { serviceId: 'web', host: 'postgres.example.com' },
          { serviceId: 'api', host: '' },
        ],
        databases,
      ),
    ).toEqual([]);
  });
});
