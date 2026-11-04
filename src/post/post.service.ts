import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { PostDto } from './dto/post.schema';

@Injectable()
export class PostService {
  constructor(private readonly prisma: PrismaService) {}

  async getAllPosts() {
    const posts = await this.prisma.post.findMany({
      include: {
        author: true,
      },
    });

    return {
      success: true,
      message: 'Posts retrieved successfully',
      data: posts,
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

  async getPostById(id: number) {
    const post = await this.prisma.post.findUnique({
      where: { id },
      include: {
        author: true,
      },
    });

    return {
      success: true,
      message: 'Post retrieved successfully',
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
