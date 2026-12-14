import {
  Body, Controller, Delete, Get, HttpCode, Param, ParseIntPipe, Patch, Post,
} from '@nestjs/common';
import type { AuthUser } from '../auth/auth.types.js';
import { CurrentUser } from '../auth/decorators.js';
import { CreateReadingListItemDto } from './dto/create-reading-list-item.dto.js';
import { UpdateReadingListItemDto } from './dto/update-reading-list-item.dto.js';
import { ReadingListService } from './reading-list.service.js';

// Every route here is private: you only ever see and change your own list.
@Controller('reading-list')
export class ReadingListController {
  constructor(private readonly readingList: ReadingListService) {}

  @Get()
  findAll(@CurrentUser() user: AuthUser) {
    return this.readingList.findAll(user);
  }

  @Get(':id')
  findOne(@Param('id', ParseIntPipe) id: number, @CurrentUser() user: AuthUser) {
    return this.readingList.findOne(id, user);
  }

  @Post()
  create(@Body() dto: CreateReadingListItemDto, @CurrentUser() user: AuthUser) {
    return this.readingList.create(dto, user);
  }

  @Patch(':id')
  update(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: UpdateReadingListItemDto,
    @CurrentUser() user: AuthUser,
  ) {
    return this.readingList.update(id, dto, user);
  }

  @Delete(':id')
  @HttpCode(204)
  remove(@Param('id', ParseIntPipe) id: number, @CurrentUser() user: AuthUser) {
    return this.readingList.remove(id, user);
  }
}
