import { Controller, Get, Param, Query } from "@nestjs/common";
import {
  CategoryDto,
  ProductDetailDto,
  ProductPageDto,
  ProductQueryDto,
  SearchQueryDto,
  SearchResultDto,
  VehicleDto,
} from "./catalog.dto.js";
import { CatalogService } from "./catalog.service.js";

@Controller("v1")
export class CatalogController {
  constructor(private readonly catalog: CatalogService) {}

  /** فهرست قطعه‌ها با فیلتر، جست‌وجو و مرتب‌سازی */
  @Get("products")
  listProducts(@Query() query: ProductQueryDto): Promise<ProductPageDto> {
    return this.catalog.listProducts(query);
  }

  /** جزئیات یک قطعه */
  @Get("products/:slug")
  getProduct(@Param("slug") slug: string): Promise<ProductDetailDto> {
    return this.catalog.getProduct(slug);
  }

  /** پیشنهادهای نوار جست‌وجو: قطعه، دسته و خودرو */
  @Get("search")
  search(@Query() query: SearchQueryDto): Promise<SearchResultDto> {
    return this.catalog.search(query.q, query.vehicle);
  }

  @Get("categories")
  listCategories(): Promise<CategoryDto[]> {
    return this.catalog.listCategories();
  }

  @Get("vehicles")
  listVehicles(): Promise<VehicleDto[]> {
    return this.catalog.listVehicles();
  }
}
