import { PaginatedResponse, PaginationOptions } from '../types/pagination.type';

export async function paginate<T>(
  model: any,
  options: PaginationOptions,
  baseUrl: string,
  queryOptions: {
    where?: any;
    orderBy?: any;
    include?: any;
  } = {},
): Promise<PaginatedResponse<T>> {
  const page = Math.max(1, Number(options.page) || 1);
  const limit = Math.min(100, Math.max(1, Number(options.limit) || 10));

  const skip = (page - 1) * limit;

  const where = queryOptions.where ?? {};

  const [data, total] = await Promise.all([
    model.findMany({
      where,
      orderBy: queryOptions.orderBy,
      include: queryOptions.include,
      skip,
      take: limit,
    }),
    model.count({ where }),
  ]);

  const lastPage = Math.ceil(total / limit);

  const buildUrl = (pageNumber: number) => {
    const params = new URLSearchParams();

    Object.entries(options).forEach(([key, value]) => {
      if (value !== undefined && value !== null && value !== '') {
        params.set(key, String(value));
      }
    });

    params.set('page', String(pageNumber));
    params.set('limit', String(limit));

    return `${baseUrl}?${params.toString()}`;
  };

  return {
    data,
    meta: {
      current_page: page,
      per_page: limit,
      total,
      last_page: lastPage,
      from: total > 0 ? skip + 1 : null,
      to: total > 0 ? skip + data.length : null,
    },
    links: {
      first: buildUrl(1),
      last: buildUrl(lastPage),
      prev: page > 1 ? buildUrl(page - 1) : null,
      next: page < lastPage ? buildUrl(page + 1) : null,
    },
  };
}
