import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { PostDto } from './dto/post.schema';
import { PaginationDto } from '../common/dto/pagination.dto';
import { paginate } from '../common/pagination/pagination';

@Injectable()
export class PostService {
  constructor(private readonly prisma: PrismaService) {}

  async findAllPagination(query: PaginationDto) {
    const { search, sortBy, sortOrder } = query;

    const allowedSortFields = ['title', 'content'];

    const sortField = allowedSortFields.includes(sortBy ?? '') ? sortBy! : null;

    const where = {
      ...(search && {
        OR: [
          {
            title: {
              contains: search,
              mode: 'insensitive',
            },
          },
          {
            content: {
              contains: search,
              mode: 'insensitive',
            },
          },
        ],
      }),
    };

    const orderBy = [
      ...(sortField ? [{ [sortField]: sortOrder || 'asc' }] : []),
      { createdAt: 'desc' },
    ];

    const posts = await paginate(
      this.prisma.post,
      query,
      '/api/posts/pagination',
      {
        where,
        orderBy,
      },
    );

    return {
      success: true,
      message: 'Posts pagination retrieved successfully',
      data: posts.data,
      meta: posts.meta,
      links: posts.links,
    };
  }

  async findAll() {
    const posts = await this.prisma.post.findMany({
      include: {
        author: {
          select: {
            id: true,
            name: true,
            email: true,
            createdAt: true,
            updatedAt: true,
          },
        },
      },
    });

    return {
      success: true,
      message: 'Posts retrieved successfully',
      data: posts,
    };
  }

  async findById(id: number) {
    const post = await this.prisma.post.findUnique({
      where: { id },
      include: {
        author: {
          select: {
            id: true,
            name: true,
            email: true,
            createdAt: true,
            updatedAt: true,
          },
        },
      },
    });

    return {
      success: true,
      message: 'Post retrieved successfully',
      data: post,
    };
  }

  async createPost(data: PostDto, authorId: number) {
    const post = await this.prisma.post.create({
      data: {
        ...data,
        authorId,
      },
    });

    return {
      success: true,
      message: 'Post created successfully',
      data: post,
    };
  }

  async updatePost(data: PostDto, id: number, authorId: number) {
    const post = await this.prisma.post.update({
      where: { id },
      data: {
        ...data,
        authorId,
      },
    });

    return {
      success: true,
      message: 'Post updated successfully',
      data: post,
    };
  }

  async deletePost(id: number) {
    await this.prisma.post.delete({
      where: { id },
    });

    return {
      success: true,
      message: 'Post deleted successfully',
    };
  }
}
