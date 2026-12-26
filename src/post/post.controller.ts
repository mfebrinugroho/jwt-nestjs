import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  ParseIntPipe,
  Post,
  Put,
  Query,
} from '@nestjs/common';
import { PostService } from './post.service';
import { ZodValidationPipe } from '../common/pipes/zod-validation.pipe';
import { postSchema } from './dto/post.schema';
import type { PostDto } from './dto/post.schema';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import type { User } from '../common/types/user.type';
import { type PaginationDto } from '../common/dto/pagination.dto';

@Controller('posts')
export class PostController {
  constructor(private readonly postService: PostService) {}

  @Get()
  findAll() {
    return this.postService.findAll();
  }

  @Get('pagination')
  findAllPagination(@Query() query: PaginationDto) {
    return this.postService.findAllPagination(query);
  }

  @Get(':id')
  findById(@Param('id', ParseIntPipe) id: number) {
    return this.postService.findById(id);
  }

  @Post()
  createPost(
    @Body(new ZodValidationPipe(postSchema))
    body: PostDto,
    @CurrentUser() user: User,
  ) {
    return this.postService.createPost(body, user.id);
  }

  @Put(':id')
  updatePost(
    @Param('id', ParseIntPipe) id: number,
    @Body(new ZodValidationPipe(postSchema))
    body: PostDto,
    @CurrentUser() user: User,
  ) {
    return this.postService.updatePost(body, id, user.id);
  }

  @Delete(':id')
  deletePost(@Param('id', ParseIntPipe) id: number) {
    return this.postService.deletePost(id);
  }
}
