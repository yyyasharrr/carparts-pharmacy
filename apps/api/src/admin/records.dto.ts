import { Type } from "class-transformer";
import {
  ArrayMaxSize,
  IsArray,
  IsBoolean,
  IsDateString,
  IsEnum,
  IsInt,
  IsNotEmpty,
  IsObject,
  IsOptional,
  IsString,
  IsUUID,
  Max,
  MaxLength,
  Min,
  ValidateNested,
} from "class-validator";
import {
  ApplicationStatus,
  CustomerStatus,
  CustomerType,
  IntegrationStatus,
  LogLevel,
  MessageSender,
  OrderStatus,
  PaymentStatus,
  ProductCondition,
  ProductStatus,
  PublishStatus,
  ReturnStatus,
  ReturnType,
  StaffRole,
  StaffStatus,
  TicketPriority,
  TicketStatus,
  TransactionStatus,
} from "../generated/prisma/enums.js";

const MAX_RIAL = 1e13;
const MAX_STOCK = 1_000_000;

// ───────────── کاتالوگ ─────────────

export class SaleUnitRecord {
  @IsUUID()
  id: string;

  @IsString() @IsNotEmpty() @MaxLength(40)
  name: string;

  @IsInt() @Min(1) @Max(10_000)
  perUnit: number;

  @IsInt() @Min(0) @Max(MAX_RIAL)
  retailPrice: number;

  @IsInt() @Min(0) @Max(MAX_RIAL)
  wholesalePrice: number;

  @IsInt() @Min(0) @Max(MAX_STOCK)
  retailStock: number;

  @IsInt() @Min(0) @Max(MAX_STOCK)
  wholesaleStock: number;
}

export class ProductRecord {
  @IsUUID()
  id: string;

  @IsString() @IsNotEmpty() @MaxLength(200)
  name: string;

  /** نام برند؛ اگر تازه باشد ساخته می‌شود */
  @IsString() @IsNotEmpty() @MaxLength(80)
  brand: string;

  @IsUUID()
  categoryId: string;

  @IsString() @IsNotEmpty() @MaxLength(60)
  sku: string;

  @IsString() @MaxLength(60)
  partNumber: string;

  @IsArray() @ArrayMaxSize(60) @IsString({ each: true }) @MaxLength(60, { each: true })
  oemCodes: string[];

  @IsString() @MaxLength(60)
  barcode: string;

  /** قیمت و موجودی واحد پایه (عدد)؛ همه‌ی مبلغ‌ها ریال */
  @IsInt() @Min(0) @Max(MAX_RIAL)
  retailPrice: number;

  @IsInt() @Min(0) @Max(MAX_RIAL)
  wholesalePrice: number;

  @IsInt() @Min(0) @Max(MAX_RIAL)
  purchasePrice: number;

  @IsInt() @Min(0) @Max(MAX_STOCK)
  retailStock: number;

  @IsInt() @Min(0) @Max(MAX_STOCK)
  wholesaleStock: number;

  /** واحدهای بسته‌ای؛ این فهرست جایگزین فهرست قبلی می‌شود */
  @IsArray() @ArrayMaxSize(10) @ValidateNested({ each: true }) @Type(() => SaleUnitRecord)
  saleUnits: SaleUnitRecord[];

  @IsInt() @Min(0) @Max(MAX_STOCK)
  lowStockThreshold: number;

  @IsEnum(ProductStatus)
  status: ProductStatus;

  @IsEnum(ProductCondition)
  condition: ProductCondition;

  @IsString() @MaxLength(200)
  warranty: string;

  @IsArray() @ArrayMaxSize(300) @IsUUID(undefined, { each: true })
  vehicleIds: string[];

  /** نشانی /media، نشانی https یا data URL تازه */
  @IsArray() @ArrayMaxSize(12) @IsString({ each: true })
  images: string[];

  @IsArray() @ArrayMaxSize(4) @IsString({ each: true })
  videos: string[];

  @IsInt() @Min(0) @Max(360)
  hue: number;
}

export class VehicleRecord {
  @IsUUID()
  id: string;

  @IsString() @IsNotEmpty() @MaxLength(60)
  make: string;

  @IsString() @IsNotEmpty() @MaxLength(80)
  model: string;

  @IsString() @MaxLength(80)
  trim: string;

  @IsString() @MaxLength(60)
  years: string;

  @IsString() @MaxLength(120)
  engine: string;

  @IsString() @MaxLength(120)
  gearbox: string;

  /** مشخصات نمایشی مقایسه: engineVolume، power، torque و… */
  @IsObject()
  specs: Record<string, string>;
}

export class CategoryRecord {
  @IsUUID()
  id: string;

  @IsString() @IsNotEmpty() @MaxLength(80)
  name: string;

  @IsOptional() @IsUUID()
  parentId: string | null;

  @IsInt() @Min(0) @Max(10_000)
  sortOrder: number;

  @IsBoolean()
  isActive: boolean;

  @IsInt() @Min(0) @Max(360)
  hue: number;
}

export class PackItemRecord {
  @IsUUID()
  productId: string;

  @IsInt() @Min(1) @Max(1000)
  quantity: number;
}

export class PackRecord {
  @IsUUID()
  id: string;

  @IsString() @IsNotEmpty() @MaxLength(160)
  name: string;

  @IsString() @MaxLength(500)
  description: string;

  @IsArray() @ArrayMaxSize(50) @ValidateNested({ each: true }) @Type(() => PackItemRecord)
  items: PackItemRecord[];

  @IsInt() @Min(0) @Max(MAX_RIAL)
  price: number;

  @IsInt() @Min(0) @Max(MAX_RIAL)
  wholesalePrice: number;

  @IsBoolean()
  isActive: boolean;
}

export class MovementInput {
  @IsUUID()
  id: string;

  @IsString() @IsNotEmpty() @MaxLength(160)
  title: string;

  @IsString() @IsNotEmpty() @MaxLength(300)
  productLabel: string;

  @IsInt() @Min(-MAX_STOCK) @Max(MAX_STOCK)
  delta: number;

  @IsString() @MaxLength(80)
  unitLabel: string;

  @IsString() @MaxLength(120)
  warehouse: string;

  @IsString() @MaxLength(80)
  reference: string;
}

export class MovementRecord extends MovementInput {
  createdAt: Date;
}

// ───────────── سفارش، مشتری، مالی ─────────────

export class OrderItemRecord {
  name: string;
  quantity: number;
  unitPrice: number;
  unitLabel: string;
}

export class OrderEventRecord {
  label: string;
  createdAt: Date;
}

export class OrderRecord {
  id: string;
  number: string;
  customerId: string | null;
  customerName: string;
  customerType: CustomerType;
  phone: string;
  city: string;
  address: string;
  status: OrderStatus;
  paymentStatus: PaymentStatus;
  paymentMethod: string;
  itemsTotal: number;
  shippingCost: number;
  carrier: string;
  trackingCode: string;
  createdAt: Date;
  items: OrderItemRecord[];
  events: OrderEventRecord[];
}

export class OrderPatch {
  @IsEnum(OrderStatus)
  status: OrderStatus;

  @IsString() @MaxLength(80)
  carrier: string;

  @IsString() @MaxLength(80)
  trackingCode: string;

  /** تاریخچه فقط اضافه می‌شود؛ زمان را سرور می‌گذارد */
  @IsArray() @ArrayMaxSize(5) @IsString({ each: true }) @MaxLength(500, { each: true })
  appendEvents: string[];
}

export class CustomerInput {
  @IsUUID()
  id: string;

  @IsString() @IsNotEmpty() @MaxLength(160)
  name: string;

  @IsEnum(CustomerType)
  type: CustomerType;

  @IsString() @IsNotEmpty() @MaxLength(30)
  phone: string;

  @IsString() @MaxLength(120)
  email: string;

  @IsString() @MaxLength(80)
  city: string;

  @IsString() @MaxLength(300)
  address: string;

  @IsEnum(CustomerStatus)
  status: CustomerStatus;

  @IsString() @MaxLength(160)
  businessName: string;

  @IsInt() @Min(0) @Max(100)
  discountPercent: number;

  @IsArray() @ArrayMaxSize(30) @IsString({ each: true })
  vehicles: string[];
}

export class CustomerRecord extends CustomerInput {
  joinedAt: Date;
}

export class ApplicationRecord {
  id: string;
  businessName: string;
  ownerName: string;
  phone: string;
  city: string;
  address: string;
  status: ApplicationStatus;
  documents: string[];
  note: string;
  createdAt: Date;
}

export class ApplicationPatch {
  @IsEnum(ApplicationStatus)
  status: ApplicationStatus;

  @IsString() @MaxLength(1000)
  note: string;
}

export class TransactionInput {
  @IsUUID()
  id: string;

  @IsString() @IsNotEmpty() @MaxLength(80)
  kind: string;

  @IsString() @MaxLength(80)
  gateway: string;

  @IsString() @MaxLength(40)
  orderNumber: string;

  @IsString() @MaxLength(160)
  customerName: string;

  @IsInt() @Min(0) @Max(MAX_RIAL)
  amount: number;

  @IsEnum(TransactionStatus)
  status: TransactionStatus;

  @IsString() @MaxLength(80)
  reference: string;
}

export class TransactionRecord extends TransactionInput {
  createdAt: Date;
}

export class ExpenseRecord {
  @IsUUID()
  id: string;

  @IsString() @IsNotEmpty() @MaxLength(160)
  title: string;

  @IsString() @MaxLength(80)
  category: string;

  @IsInt() @Min(0) @Max(MAX_RIAL)
  amount: number;

  /** تاریخ میلادی YYYY-MM-DD */
  @IsDateString({ strict: true })
  spentOn: string;

  @IsString() @MaxLength(500)
  note: string;
}

// ───────────── پشتیبانی و مرجوعی ─────────────

export class MessageInput {
  @IsEnum(MessageSender)
  sender: MessageSender;

  @IsString() @IsNotEmpty() @MaxLength(4000)
  text: string;

  @IsArray() @ArrayMaxSize(8) @IsString({ each: true })
  images: string[];
}

export class MessageRecord {
  sender: MessageSender;
  text: string;
  images: string[];
  createdAt: Date;
}

export class TicketRecord {
  id: string;
  subject: string;
  customerName: string;
  phone: string;
  priority: TicketPriority;
  status: TicketStatus;
  orderNumber: string;
  attachments: string[];
  createdAt: Date;
  messages: MessageRecord[];
}

export class TicketPatch {
  @IsEnum(TicketPriority)
  priority: TicketPriority;

  @IsEnum(TicketStatus)
  status: TicketStatus;

  @IsArray() @ArrayMaxSize(5) @ValidateNested({ each: true }) @Type(() => MessageInput)
  appendMessages: MessageInput[];
}

export class ReturnRecord {
  id: string;
  orderNumber: string;
  customerName: string;
  productName: string;
  type: ReturnType;
  reason: string;
  description: string;
  status: ReturnStatus;
  documents: string[];
  inspection: string[];
  managerNote: string;
  result: string;
  disposition: string;
  amount: number;
  createdAt: Date;
  messages: MessageRecord[];
}

export class ReturnPatch {
  @IsEnum(ReturnStatus)
  status: ReturnStatus;

  @IsString() @MaxLength(2000)
  managerNote: string;

  @IsString() @MaxLength(500)
  result: string;

  @IsString() @MaxLength(200)
  disposition: string;

  @IsArray() @ArrayMaxSize(40) @IsString({ each: true })
  inspection: string[];

  @IsArray() @ArrayMaxSize(40) @IsString({ each: true })
  documents: string[];

  @IsArray() @ArrayMaxSize(5) @ValidateNested({ each: true }) @Type(() => MessageInput)
  appendMessages: MessageInput[];
}

// ───────────── محتوای بلند سایت ─────────────

export class ArticleRecord {
  @IsUUID()
  id: string;

  @IsString() @IsNotEmpty() @MaxLength(200)
  title: string;

  @IsString() @MaxLength(80)
  category: string;

  @IsString() @MaxLength(600)
  excerpt: string;

  @IsString() @MaxLength(60_000)
  body: string;

  @IsString()
  imageUrl: string;

  @IsString() @MaxLength(120)
  author: string;

  @IsEnum(PublishStatus)
  status: PublishStatus;

  @IsBoolean()
  isFeatured: boolean;

  @IsInt() @Min(1) @Max(120)
  readMinutes: number;

  /** تاریخ میلادی YYYY-MM-DD */
  @IsDateString({ strict: true })
  publishedOn: string;
}

export class DiagnosticRecord {
  @IsUUID()
  id: string;

  @IsString() @IsNotEmpty() @MaxLength(200)
  symptom: string;

  @IsString() @MaxLength(1000)
  description: string;

  @IsBoolean()
  isActive: boolean;

  @IsString() @IsNotEmpty() @MaxLength(80)
  startId: string;

  @IsArray() @ArrayMaxSize(60) @IsObject({ each: true })
  questions: Record<string, unknown>[];

  @IsArray() @ArrayMaxSize(60) @IsObject({ each: true })
  diagnoses: Record<string, unknown>[];
}

// ───────────── پرسنل و سیستم ─────────────

export class StaffInput {
  @IsUUID()
  id: string;

  @IsString() @IsNotEmpty() @MaxLength(120)
  name: string;

  @IsEnum(StaffRole)
  role: StaffRole;

  /** با همین شماره وارد پنل می‌شود */
  @IsString() @IsNotEmpty() @MaxLength(30)
  phone: string;

  @IsEnum(StaffStatus)
  status: StaffStatus;

  @IsBoolean()
  totpEnabled: boolean;
}

export class StaffRecord extends StaffInput {
  lastLoginAt: Date | null;
  /** تا وقتی گذرواژه ندارد نمی‌تواند وارد شود */
  hasPassword: boolean;
}

export class IntegrationRecord {
  id: string;
  name: string;
  description: string;
  status: IntegrationStatus;
  detail: string;
}

export class IntegrationPatch {
  @IsEnum(IntegrationStatus)
  status: IntegrationStatus;

  @IsString() @MaxLength(300)
  detail: string;
}

export class FieldChange {
  /** مثلاً «لنت ترمز جلو — قیمت خرده» */
  label: string;
  from: string;
  to: string;
}

export class AuditRecord {
  id: string;
  actor: string;
  action: string;
  entity: string;
  level: LogLevel;
  details: string;
  changes: FieldChange[];
  ip: string;
  device: string;
  createdAt: Date;
}
