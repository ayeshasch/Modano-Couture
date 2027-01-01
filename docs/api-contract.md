# API contract

Generated from `backend/app` via `backend/scripts/export_openapi.py`.
Do not edit by hand; run the export script after changing routes or schemas.

Base prefix: `/api/v1` (except `/health`). Error envelope: `{ "error": { "code", "message" } }`.

## Endpoints

| Method | Path | Auth | Summary |
|---|---|---|---|
| DELETE | `/api/v1/account` | Bearer | Delete Current Account |
| GET | `/api/v1/ai-images` | Bearer | Get Ai Images |
| DELETE | `/api/v1/ai-images/{image_id}` | Bearer | Remove Ai Image |
| GET | `/api/v1/ai/status` | Bearer | Get Ai Status |
| POST | `/api/v1/avatar` | Bearer | Post Avatar |
| PUT | `/api/v1/avatar/{image_id}/current` | Bearer | Put Current Avatar |
| DELETE | `/api/v1/cart` | Bearer | Empty Cart |
| GET | `/api/v1/cart` | Bearer | Read Cart |
| POST | `/api/v1/cart/items` | Bearer | Post Cart Item |
| DELETE | `/api/v1/cart/items/{product_id}` | Bearer | Delete Cart Item |
| PATCH | `/api/v1/cart/items/{product_id}` | Bearer | Patch Cart Item |
| POST | `/api/v1/color-analysis` | Bearer | Post Color Analysis |
| POST | `/api/v1/design/generate` | Bearer | Post Design Generate |
| GET | `/api/v1/designs` | Bearer | Get Designs |
| POST | `/api/v1/designs` | Bearer | Post Design |
| DELETE | `/api/v1/designs/{design_id}` | Bearer | Remove Design |
| GET | `/api/v1/garment-images` | Bearer | Read Garment Images |
| POST | `/api/v1/garment-images` | Bearer | Upload Garment Image |
| POST | `/api/v1/garment-images/samples` | Bearer | Post Sample Clothes |
| DELETE | `/api/v1/garment-images/{image_id}` | Bearer | Remove Garment Image |
| PUT | `/api/v1/garment-images/{image_id}` | Bearer | Put Garment Name |
| DELETE | `/api/v1/garment-images/{image_id}/separate` | Bearer | Undo Separate Garment |
| POST | `/api/v1/garment-images/{image_id}/separate` | Bearer | Post Separate Garment |
| GET | `/api/v1/me` | Bearer | Read Me |
| GET | `/api/v1/media/ai-images/{image_id}` | Public | Read Ai Image Media |
| GET | `/api/v1/media/garment-images/{image_id}` | Public | Read Garment Image Media |
| GET | `/api/v1/media/photos/{photo_id}` | Public | Read Photo Media |
| GET | `/api/v1/orders` | Bearer | Get Orders |
| POST | `/api/v1/orders/checkout` | Bearer | Post Checkout |
| GET | `/api/v1/orders/sales` | Bearer | Get Sales |
| POST | `/api/v1/orders/{order_id}/cancel` | Bearer | Post Cancel Order |
| POST | `/api/v1/orders/{order_id}/refund` | Bearer | Post Refund Order |
| GET | `/api/v1/palette` | Bearer | Read Palette |
| PUT | `/api/v1/palette` | Bearer | Update Palette |
| PUT | `/api/v1/palette/liked` | Bearer | Update Liked Colours |
| POST | `/api/v1/palette/preview` | Bearer | Preview Palette |
| POST | `/api/v1/palette/reset` | Bearer | Reset Palette |
| GET | `/api/v1/photos` | Bearer | Get Photos |
| POST | `/api/v1/photos` | Bearer | Upload Photo |
| DELETE | `/api/v1/photos/{photo_id}` | Bearer | Remove Photo |
| GET | `/api/v1/products` | Public | Browse Catalog |
| GET | `/api/v1/products/for-you` | Bearer | Browse For You |
| GET | `/api/v1/products/{product_id}` | Public | Read Catalog Product |
| GET | `/api/v1/profile` | Bearer | Read Profile |
| PUT | `/api/v1/profile` | Bearer | Write Profile |
| GET | `/api/v1/seller/products` | Bearer | List My Products |
| POST | `/api/v1/seller/products` | Bearer | Create My Product |
| GET | `/api/v1/seller/products/{product_id}` | Bearer | Read My Product |
| PUT | `/api/v1/seller/products/{product_id}` | Bearer | Update My Product |
| POST | `/api/v1/seller/products/{product_id}/archive` | Bearer | Archive My Product |
| GET | `/api/v1/seller/thrift-listings` | Bearer | List My Thrift Listings |
| POST | `/api/v1/seller/thrift-listings` | Bearer | Create My Thrift Listing |
| GET | `/api/v1/seller/thrift-listings/{listing_id}` | Bearer | Read My Thrift Listing |
| PUT | `/api/v1/seller/thrift-listings/{listing_id}` | Bearer | Update My Thrift Listing |
| POST | `/api/v1/seller/thrift-listings/{listing_id}/archive` | Bearer | Archive My Thrift Listing |
| POST | `/api/v1/shop/similar` | Public | Post Shop Similar |
| GET | `/api/v1/size-recommendation` | Bearer | Get Size Recommendation |
| POST | `/api/v1/stylist` | Bearer | Post Stylist |
| GET | `/api/v1/tailor-requests` | Bearer | List Tailor Requests |
| POST | `/api/v1/tailor-requests` | Bearer | Create Tailor Request |
| GET | `/api/v1/thrift` | Public | Browse Thrift |
| GET | `/api/v1/thrift/for-you` | Bearer | Browse Thrift For You |
| GET | `/api/v1/thrift/{listing_id}` | Public | Read Thrift Listing |
| POST | `/api/v1/thrift/{listing_id}/buy` | Bearer | Post Buy Thrift |
| POST | `/api/v1/tryon` | Bearer | Post Tryon |
| GET | `/api/v1/wallet` | Bearer | Read Wallet |
| POST | `/api/v1/wallet/demo-grant` | Bearer | Post Demo Grant |
| GET | `/api/v1/wallet/transactions` | Bearer | Read Wallet Transactions |
| GET | `/health` | Public | Health |

## Schemas

### AccountDeletionResponse

```json
{
  "properties": {
    "blobs_deleted": {
      "title": "Blobs Deleted",
      "type": "integer"
    },
    "deleted": {
      "title": "Deleted",
      "type": "boolean"
    },
    "garment_images_deleted": {
      "title": "Garment Images Deleted",
      "type": "integer"
    },
    "photos_deleted": {
      "title": "Photos Deleted",
      "type": "integer"
    },
    "products_deleted": {
      "title": "Products Deleted",
      "type": "integer"
    },
    "profile_deleted": {
      "title": "Profile Deleted",
      "type": "boolean"
    },
    "thrift_listings_deleted": {
      "title": "Thrift Listings Deleted",
      "type": "integer"
    }
  },
  "required": [
    "deleted",
    "profile_deleted",
    "photos_deleted",
    "garment_images_deleted",
    "products_deleted",
    "thrift_listings_deleted",
    "blobs_deleted"
  ],
  "title": "AccountDeletionResponse",
  "type": "object"
}
```

### AiImageDeleteResponse

```json
{
  "properties": {
    "deleted": {
      "title": "Deleted",
      "type": "boolean"
    },
    "id": {
      "title": "Id",
      "type": "string"
    }
  },
  "required": [
    "deleted",
    "id"
  ],
  "title": "AiImageDeleteResponse",
  "type": "object"
}
```

### AiImageListResponse

```json
{
  "properties": {
    "items": {
      "items": {
        "$ref": "#/components/schemas/AiImageRecord"
      },
      "title": "Items",
      "type": "array"
    }
  },
  "required": [
    "items"
  ],
  "title": "AiImageListResponse",
  "type": "object"
}
```

### AiImageRecord

```json
{
  "properties": {
    "created_at": {
      "format": "date-time",
      "title": "Created At",
      "type": "string"
    },
    "details": {
      "anyOf": [
        {
          "$ref": "#/components/schemas/PictureDetails"
        },
        {
          "type": "null"
        }
      ]
    },
    "estimate": {
      "anyOf": [
        {
          "$ref": "#/components/schemas/BodyEstimate"
        },
        {
          "type": "null"
        }
      ]
    },
    "expires_at": {
      "format": "date-time",
      "title": "Expires At",
      "type": "string"
    },
    "garment_id": {
      "anyOf": [
        {
          "type": "string"
        },
        {
          "type": "null"
        }
      ],
      "title": "Garment Id"
    },
    "garment_source": {
      "anyOf": [
        {
          "type": "string"
        },
        {
          "type": "null"
        }
      ],
      "title": "Garment Source"
    },
    "id": {
      "title": "Id",
      "type": "string"
    },
    "is_current": {
      "default": false,
      "title": "Is Current",
      "type": "boolean"
    },
    "is_sample": {
      "title": "Is Sample",
      "type": "boolean"
    },
    "kind": {
      "title": "Kind",
      "type": "string"
    },
    "model": {
      "title": "Model",
      "type": "string"
    },
    "reused": {
      "default": false,
      "title": "Reused",
      "type": "boolean"
    },
    "title": {
      "title": "Title",
      "type": "string"
    },
    "url": {
      "title": "Url",
      "type": "string"
    }
  },
  "required": [
    "id",
    "kind",
    "title",
    "url",
    "expires_at",
    "is_sample",
    "model",
    "created_at"
  ],
  "title": "AiImageRecord",
  "type": "object"
}
```

### AiStatusResponse

```json
{
  "properties": {
    "avatar_live": {
      "title": "Avatar Live",
      "type": "boolean"
    },
    "design_live": {
      "default": false,
      "title": "Design Live",
      "type": "boolean"
    },
    "tryon_live": {
      "title": "Tryon Live",
      "type": "boolean"
    }
  },
  "required": [
    "avatar_live",
    "tryon_live"
  ],
  "title": "AiStatusResponse",
  "type": "object"
}
```

### AvatarRequest

```json
{
  "additionalProperties": false,
  "properties": {
    "adult_confirmed": {
      "default": false,
      "title": "Adult Confirmed",
      "type": "boolean"
    },
    "chest_cm": {
      "anyOf": [
        {
          "maximum": 200.0,
          "minimum": 50.0,
          "type": "integer"
        },
        {
          "type": "null"
        }
      ],
      "title": "Chest Cm"
    },
    "frame": {
      "default": "neutral",
      "enum": [
        "women",
        "men",
        "neutral"
      ],
      "title": "Frame",
      "type": "string"
    },
    "height_cm": {
      "anyOf": [
        {
          "maximum": 250.0,
          "minimum": 100.0,
          "type": "integer"
        },
        {
          "type": "null"
        }
      ],
      "title": "Height Cm"
    },
    "hips_cm": {
      "anyOf": [
        {
          "maximum": 220.0,
          "minimum": 50.0,
          "type": "integer"
        },
        {
          "type": "null"
        }
      ],
      "title": "Hips Cm"
    },
    "photo_id": {
      "maxLength": 80,
      "minLength": 1,
      "title": "Photo Id",
      "type": "string"
    },
    "regenerate": {
      "default": false,
      "title": "Regenerate",
      "type": "boolean"
    },
    "skin_hex": {
      "anyOf": [
        {
          "pattern": "^#[0-9A-Fa-f]{6}$",
          "type": "string"
        },
        {
          "type": "null"
        }
      ],
      "title": "Skin Hex"
    },
    "waist_cm": {
      "anyOf": [
        {
          "maximum": 200.0,
          "minimum": 40.0,
          "type": "integer"
        },
        {
          "type": "null"
        }
      ],
      "title": "Waist Cm"
    }
  },
  "required": [
    "photo_id"
  ],
  "title": "AvatarRequest",
  "type": "object"
}
```

### BodyEstimate

```json
{
  "description": "What the AI judged from the photo. A guess to start the sliders from, never a measurement.",
  "properties": {
    "chest_cm": {
      "maximum": 160.0,
      "minimum": 60.0,
      "title": "Chest Cm",
      "type": "integer"
    },
    "height_cm": {
      "maximum": 215.0,
      "minimum": 130.0,
      "title": "Height Cm",
      "type": "integer"
    },
    "hips_cm": {
      "maximum": 170.0,
      "minimum": 60.0,
      "title": "Hips Cm",
      "type": "integer"
    },
    "waist_cm": {
      "maximum": 160.0,
      "minimum": 50.0,
      "title": "Waist Cm",
      "type": "integer"
    }
  },
  "required": [
    "height_cm",
    "chest_cm",
    "waist_cm",
    "hips_cm"
  ],
  "title": "BodyEstimate",
  "type": "object"
}
```

### Body_upload_garment_image_api_v1_garment_images_post

```json
{
  "properties": {
    "file": {
      "contentMediaType": "application/octet-stream",
      "format": "binary",
      "title": "File",
      "type": "string"
    },
    "purpose": {
      "default": "garment",
      "enum": [
        "garment",
        "design"
      ],
      "title": "Purpose",
      "type": "string"
    },
    "title": {
      "default": "",
      "maxLength": 80,
      "title": "Title",
      "type": "string"
    }
  },
  "required": [
    "file"
  ],
  "title": "Body_upload_garment_image_api_v1_garment_images_post",
  "type": "object"
}
```

### Body_upload_photo_api_v1_photos_post

```json
{
  "properties": {
    "file": {
      "contentMediaType": "application/octet-stream",
      "format": "binary",
      "title": "File",
      "type": "string"
    }
  },
  "required": [
    "file"
  ],
  "title": "Body_upload_photo_api_v1_photos_post",
  "type": "object"
}
```

### BrandFacet

```json
{
  "properties": {
    "id": {
      "title": "Id",
      "type": "string"
    },
    "initials": {
      "title": "Initials",
      "type": "string"
    },
    "name": {
      "title": "Name",
      "type": "string"
    },
    "tagline": {
      "title": "Tagline",
      "type": "string"
    }
  },
  "required": [
    "id",
    "initials",
    "name",
    "tagline"
  ],
  "title": "BrandFacet",
  "type": "object"
}
```

### BudgetSearchItem

```json
{
  "properties": {
    "brand": {
      "title": "Brand",
      "type": "string"
    },
    "category": {
      "title": "Category",
      "type": "string"
    },
    "colour": {
      "anyOf": [
        {
          "type": "string"
        },
        {
          "type": "null"
        }
      ],
      "title": "Colour"
    },
    "currency": {
      "default": "PKR",
      "title": "Currency",
      "type": "string"
    },
    "id": {
      "title": "Id",
      "type": "string"
    },
    "image_url": {
      "anyOf": [
        {
          "type": "string"
        },
        {
          "type": "null"
        }
      ],
      "title": "Image Url"
    },
    "is_sample": {
      "default": false,
      "title": "Is Sample",
      "type": "boolean"
    },
    "name": {
      "title": "Name",
      "type": "string"
    },
    "price_minor": {
      "title": "Price Minor",
      "type": "integer"
    },
    "score": {
      "title": "Score",
      "type": "number"
    },
    "stock": {
      "title": "Stock",
      "type": "integer"
    }
  },
  "required": [
    "id",
    "name",
    "brand",
    "category",
    "price_minor",
    "stock",
    "score"
  ],
  "title": "BudgetSearchItem",
  "type": "object"
}
```

### BudgetSearchRequest

```json
{
  "additionalProperties": false,
  "properties": {
    "category": {
      "anyOf": [
        {
          "maxLength": 60,
          "type": "string"
        },
        {
          "type": "null"
        }
      ],
      "title": "Category"
    },
    "colour": {
      "anyOf": [
        {
          "maxLength": 32,
          "type": "string"
        },
        {
          "type": "null"
        }
      ],
      "title": "Colour"
    },
    "limit": {
      "default": 12,
      "maximum": 50.0,
      "minimum": 1.0,
      "title": "Limit",
      "type": "integer"
    },
    "max_price_minor": {
      "exclusiveMinimum": 0.0,
      "maximum": 100000000.0,
      "title": "Max Price Minor",
      "type": "integer"
    },
    "min_price_minor": {
      "default": 0,
      "minimum": 0.0,
      "title": "Min Price Minor",
      "type": "integer"
    },
    "query": {
      "default": "",
      "maxLength": 200,
      "title": "Query",
      "type": "string"
    }
  },
  "required": [
    "max_price_minor"
  ],
  "title": "BudgetSearchRequest",
  "type": "object"
}
```

### BudgetSearchResponse

```json
{
  "properties": {
    "above_budget": {
      "items": {
        "$ref": "#/components/schemas/BudgetSearchItem"
      },
      "title": "Above Budget",
      "type": "array"
    },
    "total_within_budget": {
      "title": "Total Within Budget",
      "type": "integer"
    },
    "within_budget": {
      "items": {
        "$ref": "#/components/schemas/BudgetSearchItem"
      },
      "title": "Within Budget",
      "type": "array"
    }
  },
  "required": [
    "within_budget",
    "above_budget",
    "total_within_budget"
  ],
  "title": "BudgetSearchResponse",
  "type": "object"
}
```

### CartItemRequest

```json
{
  "additionalProperties": false,
  "properties": {
    "product_id": {
      "maxLength": 128,
      "minLength": 1,
      "title": "Product Id",
      "type": "string"
    },
    "quantity": {
      "default": 1,
      "maximum": 20.0,
      "minimum": 1.0,
      "title": "Quantity",
      "type": "integer"
    },
    "size": {
      "maxLength": 20,
      "minLength": 1,
      "title": "Size",
      "type": "string"
    }
  },
  "required": [
    "product_id",
    "size"
  ],
  "title": "CartItemRequest",
  "type": "object"
}
```

### CartItemUpdateRequest

```json
{
  "additionalProperties": false,
  "properties": {
    "quantity": {
      "maximum": 20.0,
      "minimum": 1.0,
      "title": "Quantity",
      "type": "integer"
    },
    "size": {
      "maxLength": 20,
      "minLength": 1,
      "title": "Size",
      "type": "string"
    }
  },
  "required": [
    "size",
    "quantity"
  ],
  "title": "CartItemUpdateRequest",
  "type": "object"
}
```

### CartItemView

```json
{
  "properties": {
    "available": {
      "default": true,
      "title": "Available",
      "type": "boolean"
    },
    "brand": {
      "title": "Brand",
      "type": "string"
    },
    "currency": {
      "default": "PKR",
      "title": "Currency",
      "type": "string"
    },
    "image_url": {
      "anyOf": [
        {
          "type": "string"
        },
        {
          "type": "null"
        }
      ],
      "title": "Image Url"
    },
    "line_total_minor": {
      "title": "Line Total Minor",
      "type": "integer"
    },
    "product_id": {
      "title": "Product Id",
      "type": "string"
    },
    "quantity": {
      "title": "Quantity",
      "type": "integer"
    },
    "size": {
      "title": "Size",
      "type": "string"
    },
    "stock_available": {
      "title": "Stock Available",
      "type": "integer"
    },
    "title": {
      "title": "Title",
      "type": "string"
    },
    "unit_price_minor": {
      "title": "Unit Price Minor",
      "type": "integer"
    }
  },
  "required": [
    "product_id",
    "title",
    "brand",
    "size",
    "quantity",
    "unit_price_minor",
    "line_total_minor",
    "stock_available"
  ],
  "title": "CartItemView",
  "type": "object"
}
```

### CartResponse

```json
{
  "properties": {
    "currency": {
      "default": "PKR",
      "title": "Currency",
      "type": "string"
    },
    "item_count": {
      "title": "Item Count",
      "type": "integer"
    },
    "items": {
      "items": {
        "$ref": "#/components/schemas/CartItemView"
      },
      "title": "Items",
      "type": "array"
    },
    "subtotal_minor": {
      "title": "Subtotal Minor",
      "type": "integer"
    },
    "updated_at": {
      "title": "Updated At",
      "type": "string"
    }
  },
  "required": [
    "items",
    "item_count",
    "subtotal_minor",
    "updated_at"
  ],
  "title": "CartResponse",
  "type": "object"
}
```

### CatalogFacets

```json
{
  "properties": {
    "brands": {
      "items": {
        "$ref": "#/components/schemas/BrandFacet"
      },
      "title": "Brands",
      "type": "array"
    },
    "categories": {
      "items": {
        "type": "string"
      },
      "title": "Categories",
      "type": "array"
    },
    "colours": {
      "items": {
        "type": "string"
      },
      "title": "Colours",
      "type": "array"
    },
    "locations": {
      "items": {
        "type": "string"
      },
      "title": "Locations",
      "type": "array"
    },
    "max_price_minor": {
      "title": "Max Price Minor",
      "type": "integer"
    },
    "outlets": {
      "items": {
        "type": "string"
      },
      "title": "Outlets",
      "type": "array"
    },
    "sizes": {
      "items": {
        "type": "string"
      },
      "title": "Sizes",
      "type": "array"
    },
    "styles": {
      "items": {
        "type": "string"
      },
      "title": "Styles",
      "type": "array"
    }
  },
  "required": [
    "brands",
    "categories",
    "styles",
    "colours",
    "sizes",
    "outlets",
    "locations",
    "max_price_minor"
  ],
  "title": "CatalogFacets",
  "type": "object"
}
```

### CatalogResponse

```json
{
  "properties": {
    "catalog_total": {
      "title": "Catalog Total",
      "type": "integer"
    },
    "facets": {
      "$ref": "#/components/schemas/CatalogFacets"
    },
    "is_sample_catalog": {
      "title": "Is Sample Catalog",
      "type": "boolean"
    },
    "items": {
      "items": {
        "$ref": "#/components/schemas/ProductResponse"
      },
      "title": "Items",
      "type": "array"
    },
    "total": {
      "title": "Total",
      "type": "integer"
    }
  },
  "required": [
    "items",
    "total",
    "catalog_total",
    "is_sample_catalog",
    "facets"
  ],
  "title": "CatalogResponse",
  "type": "object"
}
```

### CheckoutRequest

```json
{
  "additionalProperties": false,
  "properties": {
    "idempotency_key": {
      "maxLength": 128,
      "minLength": 4,
      "title": "Idempotency Key",
      "type": "string"
    }
  },
  "required": [
    "idempotency_key"
  ],
  "title": "CheckoutRequest",
  "type": "object"
}
```

### ColorAnalysisRequest

```json
{
  "additionalProperties": false,
  "properties": {
    "photo_id": {
      "maxLength": 80,
      "minLength": 1,
      "title": "Photo Id",
      "type": "string"
    }
  },
  "required": [
    "photo_id"
  ],
  "title": "ColorAnalysisRequest",
  "type": "object"
}
```

### ColorAnalysisResponse

```json
{
  "properties": {
    "confidence": {
      "title": "Confidence",
      "type": "number"
    },
    "guidance": {
      "title": "Guidance",
      "type": "string"
    },
    "ita_angle": {
      "title": "Ita Angle",
      "type": "number"
    },
    "lightness": {
      "title": "Lightness",
      "type": "integer"
    },
    "palette": {
      "$ref": "#/components/schemas/PaletteResponse"
    },
    "skin_hex": {
      "title": "Skin Hex",
      "type": "string"
    },
    "tone_bucket": {
      "title": "Tone Bucket",
      "type": "string"
    },
    "undertone": {
      "enum": [
        "warm",
        "cool",
        "neutral",
        "uncertain"
      ],
      "title": "Undertone",
      "type": "string"
    }
  },
  "required": [
    "ita_angle",
    "tone_bucket",
    "undertone",
    "lightness",
    "skin_hex",
    "confidence",
    "guidance",
    "palette"
  ],
  "title": "ColorAnalysisResponse",
  "type": "object"
}
```

### ColourInput

```json
{
  "properties": {
    "hex": {
      "pattern": "^#[0-9A-Fa-f]{6}$",
      "title": "Hex",
      "type": "string"
    },
    "name": {
      "maxLength": 40,
      "minLength": 1,
      "title": "Name",
      "type": "string"
    }
  },
  "required": [
    "name",
    "hex"
  ],
  "title": "ColourInput",
  "type": "object"
}
```

### ColourResponse

```json
{
  "properties": {
    "hex": {
      "pattern": "^#[0-9A-Fa-f]{6}$",
      "title": "Hex",
      "type": "string"
    },
    "name": {
      "title": "Name",
      "type": "string"
    }
  },
  "required": [
    "name",
    "hex"
  ],
  "title": "ColourResponse",
  "type": "object"
}
```

### DesignColour

```json
{
  "properties": {
    "hex": {
      "title": "Hex",
      "type": "string"
    },
    "name": {
      "title": "Name",
      "type": "string"
    }
  },
  "required": [
    "name",
    "hex"
  ],
  "title": "DesignColour",
  "type": "object"
}
```

### DesignCreateRequest

```json
{
  "additionalProperties": false,
  "properties": {
    "category": {
      "title": "Category",
      "type": "string"
    },
    "colours": {
      "items": {
        "type": "string"
      },
      "maxItems": 4,
      "title": "Colours",
      "type": "array"
    },
    "fabric": {
      "default": "",
      "maxLength": 60,
      "title": "Fabric",
      "type": "string"
    },
    "fit": {
      "default": "",
      "maxLength": 40,
      "title": "Fit",
      "type": "string"
    },
    "garment_image_id": {
      "anyOf": [
        {
          "maxLength": 128,
          "type": "string"
        },
        {
          "type": "null"
        }
      ],
      "title": "Garment Image Id"
    },
    "notes": {
      "default": "",
      "maxLength": 500,
      "title": "Notes",
      "type": "string"
    },
    "title": {
      "maxLength": 120,
      "minLength": 3,
      "title": "Title",
      "type": "string"
    }
  },
  "required": [
    "title",
    "category"
  ],
  "title": "DesignCreateRequest",
  "type": "object"
}
```

### DesignDeleteResponse

```json
{
  "properties": {
    "deleted": {
      "title": "Deleted",
      "type": "boolean"
    },
    "id": {
      "title": "Id",
      "type": "string"
    }
  },
  "required": [
    "deleted",
    "id"
  ],
  "title": "DesignDeleteResponse",
  "type": "object"
}
```

### DesignGenerateRequest

```json
{
  "additionalProperties": false,
  "properties": {
    "prompt": {
      "maxLength": 400,
      "minLength": 3,
      "title": "Prompt",
      "type": "string"
    }
  },
  "required": [
    "prompt"
  ],
  "title": "DesignGenerateRequest",
  "type": "object"
}
```

### DesignListResponse

```json
{
  "properties": {
    "items": {
      "items": {
        "$ref": "#/components/schemas/DesignRecord"
      },
      "title": "Items",
      "type": "array"
    }
  },
  "required": [
    "items"
  ],
  "title": "DesignListResponse",
  "type": "object"
}
```

### DesignRecord

```json
{
  "properties": {
    "category": {
      "title": "Category",
      "type": "string"
    },
    "colours": {
      "items": {
        "type": "string"
      },
      "title": "Colours",
      "type": "array"
    },
    "created_at": {
      "title": "Created At",
      "type": "string"
    },
    "fabric": {
      "title": "Fabric",
      "type": "string"
    },
    "fit": {
      "title": "Fit",
      "type": "string"
    },
    "garment_image_id": {
      "anyOf": [
        {
          "type": "string"
        },
        {
          "type": "null"
        }
      ],
      "title": "Garment Image Id"
    },
    "id": {
      "title": "Id",
      "type": "string"
    },
    "image_url": {
      "anyOf": [
        {
          "type": "string"
        },
        {
          "type": "null"
        }
      ],
      "title": "Image Url"
    },
    "notes": {
      "title": "Notes",
      "type": "string"
    },
    "owner_uid": {
      "title": "Owner Uid",
      "type": "string"
    },
    "source": {
      "title": "Source",
      "type": "string"
    },
    "title": {
      "title": "Title",
      "type": "string"
    }
  },
  "required": [
    "id",
    "owner_uid",
    "title",
    "category",
    "colours",
    "fabric",
    "fit",
    "notes",
    "source",
    "created_at"
  ],
  "title": "DesignRecord",
  "type": "object"
}
```

### DesignSketchResponse

```json
{
  "properties": {
    "category": {
      "title": "Category",
      "type": "string"
    },
    "colours": {
      "items": {
        "$ref": "#/components/schemas/DesignColour"
      },
      "title": "Colours",
      "type": "array"
    },
    "fabric": {
      "title": "Fabric",
      "type": "string"
    },
    "fit": {
      "title": "Fit",
      "type": "string"
    },
    "image_data_url": {
      "title": "Image Data Url",
      "type": "string"
    },
    "is_sample": {
      "default": true,
      "title": "Is Sample",
      "type": "boolean"
    },
    "notes": {
      "title": "Notes",
      "type": "string"
    },
    "title": {
      "title": "Title",
      "type": "string"
    }
  },
  "required": [
    "title",
    "category",
    "colours",
    "fabric",
    "fit",
    "notes",
    "image_data_url"
  ],
  "title": "DesignSketchResponse",
  "type": "object"
}
```

### GarmentImageDeleteResponse

```json
{
  "properties": {
    "deleted": {
      "title": "Deleted",
      "type": "boolean"
    },
    "id": {
      "title": "Id",
      "type": "string"
    }
  },
  "required": [
    "deleted",
    "id"
  ],
  "title": "GarmentImageDeleteResponse",
  "type": "object"
}
```

### GarmentImageListResponse

```json
{
  "properties": {
    "items": {
      "items": {
        "$ref": "#/components/schemas/GarmentImageResponse"
      },
      "title": "Items",
      "type": "array"
    }
  },
  "required": [
    "items"
  ],
  "title": "GarmentImageListResponse",
  "type": "object"
}
```

### GarmentImageResponse

```json
{
  "properties": {
    "content_type": {
      "title": "Content Type",
      "type": "string"
    },
    "created_at": {
      "format": "date-time",
      "title": "Created At",
      "type": "string"
    },
    "expires_at": {
      "format": "date-time",
      "title": "Expires At",
      "type": "string"
    },
    "height": {
      "title": "Height",
      "type": "integer"
    },
    "id": {
      "title": "Id",
      "type": "string"
    },
    "is_sample": {
      "default": false,
      "title": "Is Sample",
      "type": "boolean"
    },
    "is_separated": {
      "default": false,
      "title": "Is Separated",
      "type": "boolean"
    },
    "place": {
      "default": 8,
      "title": "Place",
      "type": "integer"
    },
    "purpose": {
      "title": "Purpose",
      "type": "string"
    },
    "size_bytes": {
      "title": "Size Bytes",
      "type": "integer"
    },
    "title": {
      "default": "",
      "title": "Title",
      "type": "string"
    },
    "url": {
      "title": "Url",
      "type": "string"
    },
    "visibility": {
      "title": "Visibility",
      "type": "string"
    },
    "width": {
      "title": "Width",
      "type": "integer"
    },
    "worn": {
      "default": "unknown",
      "enum": [
        "top",
        "layer",
        "bottom",
        "full",
        "extra",
        "unknown"
      ],
      "title": "Worn",
      "type": "string"
    }
  },
  "required": [
    "id",
    "url",
    "expires_at",
    "content_type",
    "width",
    "height",
    "size_bytes",
    "created_at",
    "purpose",
    "visibility"
  ],
  "title": "GarmentImageResponse",
  "type": "object"
}
```

### GarmentNameRequest

```json
{
  "properties": {
    "title": {
      "maxLength": 80,
      "title": "Title",
      "type": "string"
    }
  },
  "required": [
    "title"
  ],
  "title": "GarmentNameRequest",
  "type": "object"
}
```

### HTTPValidationError

```json
{
  "properties": {
    "detail": {
      "items": {
        "$ref": "#/components/schemas/ValidationError"
      },
      "title": "Detail",
      "type": "array"
    }
  },
  "title": "HTTPValidationError",
  "type": "object"
}
```

### LedgerEntryView

```json
{
  "properties": {
    "amount_minor": {
      "title": "Amount Minor",
      "type": "integer"
    },
    "counterparty": {
      "title": "Counterparty",
      "type": "string"
    },
    "created_at": {
      "title": "Created At",
      "type": "string"
    },
    "currency": {
      "default": "PKR",
      "title": "Currency",
      "type": "string"
    },
    "description": {
      "title": "Description",
      "type": "string"
    },
    "direction": {
      "title": "Direction",
      "type": "string"
    },
    "id": {
      "title": "Id",
      "type": "string"
    },
    "operation_id": {
      "title": "Operation Id",
      "type": "string"
    },
    "reference_id": {
      "title": "Reference Id",
      "type": "string"
    },
    "reference_type": {
      "title": "Reference Type",
      "type": "string"
    }
  },
  "required": [
    "id",
    "operation_id",
    "direction",
    "amount_minor",
    "counterparty",
    "description",
    "reference_type",
    "reference_id",
    "created_at"
  ],
  "title": "LedgerEntryView",
  "type": "object"
}
```

### LikedColoursRequest

```json
{
  "additionalProperties": false,
  "properties": {
    "colours": {
      "items": {
        "type": "string"
      },
      "maxItems": 19,
      "title": "Colours",
      "type": "array"
    }
  },
  "required": [
    "colours"
  ],
  "title": "LikedColoursRequest",
  "type": "object"
}
```

### MeResponse

```json
{
  "properties": {
    "email": {
      "anyOf": [
        {
          "type": "string"
        },
        {
          "type": "null"
        }
      ],
      "title": "Email"
    },
    "email_verified": {
      "title": "Email Verified",
      "type": "boolean"
    },
    "name": {
      "anyOf": [
        {
          "type": "string"
        },
        {
          "type": "null"
        }
      ],
      "title": "Name"
    },
    "uid": {
      "title": "Uid",
      "type": "string"
    }
  },
  "required": [
    "uid",
    "email",
    "name",
    "email_verified"
  ],
  "title": "MeResponse",
  "type": "object"
}
```

### OrderItemRecord

```json
{
  "properties": {
    "line_total_minor": {
      "title": "Line Total Minor",
      "type": "integer"
    },
    "product_id": {
      "title": "Product Id",
      "type": "string"
    },
    "quantity": {
      "title": "Quantity",
      "type": "integer"
    },
    "size": {
      "title": "Size",
      "type": "string"
    },
    "title": {
      "title": "Title",
      "type": "string"
    },
    "unit_price_minor": {
      "title": "Unit Price Minor",
      "type": "integer"
    }
  },
  "required": [
    "product_id",
    "title",
    "size",
    "quantity",
    "unit_price_minor",
    "line_total_minor"
  ],
  "title": "OrderItemRecord",
  "type": "object"
}
```

### OrderListResponse

```json
{
  "properties": {
    "items": {
      "items": {
        "$ref": "#/components/schemas/OrderRecord"
      },
      "title": "Items",
      "type": "array"
    }
  },
  "required": [
    "items"
  ],
  "title": "OrderListResponse",
  "type": "object"
}
```

### OrderRecord

```json
{
  "properties": {
    "buyer_uid": {
      "title": "Buyer Uid",
      "type": "string"
    },
    "created_at": {
      "title": "Created At",
      "type": "string"
    },
    "currency": {
      "default": "PKR",
      "title": "Currency",
      "type": "string"
    },
    "id": {
      "title": "Id",
      "type": "string"
    },
    "items": {
      "items": {
        "$ref": "#/components/schemas/OrderItemRecord"
      },
      "title": "Items",
      "type": "array"
    },
    "order_type": {
      "title": "Order Type",
      "type": "string"
    },
    "seller_uid": {
      "anyOf": [
        {
          "type": "string"
        },
        {
          "type": "null"
        }
      ],
      "title": "Seller Uid"
    },
    "status": {
      "title": "Status",
      "type": "string"
    },
    "total_minor": {
      "title": "Total Minor",
      "type": "integer"
    },
    "updated_at": {
      "title": "Updated At",
      "type": "string"
    }
  },
  "required": [
    "id",
    "buyer_uid",
    "order_type",
    "status",
    "items",
    "total_minor",
    "created_at",
    "updated_at"
  ],
  "title": "OrderRecord",
  "type": "object"
}
```

### OutfitIdea

```json
{
  "properties": {
    "note": {
      "title": "Note",
      "type": "string"
    },
    "product_ids": {
      "items": {
        "type": "string"
      },
      "title": "Product Ids",
      "type": "array"
    },
    "title": {
      "title": "Title",
      "type": "string"
    }
  },
  "required": [
    "title",
    "product_ids",
    "note"
  ],
  "title": "OutfitIdea",
  "type": "object"
}
```

### OutfitPiece

```json
{
  "additionalProperties": false,
  "properties": {
    "garment_id": {
      "maxLength": 128,
      "minLength": 1,
      "title": "Garment Id",
      "type": "string"
    },
    "garment_source": {
      "enum": [
        "product",
        "thrift",
        "wardrobe"
      ],
      "title": "Garment Source",
      "type": "string"
    }
  },
  "required": [
    "garment_source",
    "garment_id"
  ],
  "title": "OutfitPiece",
  "type": "object"
}
```

### PaletteResponse

```json
{
  "properties": {
    "avoid_colours": {
      "items": {
        "$ref": "#/components/schemas/PaletteSwatch"
      },
      "title": "Avoid Colours",
      "type": "array"
    },
    "best_colours": {
      "items": {
        "$ref": "#/components/schemas/PaletteSwatch"
      },
      "title": "Best Colours",
      "type": "array"
    },
    "colour_choices": {
      "default": [
        {
          "hex": "#C8A2C8",
          "name": "Lilac"
        },
        {
          "hex": "#6B3F5E",
          "name": "Plum"
        },
        {
          "hex": "#E8C4C0",
          "name": "Blush"
        },
        {
          "hex": "#C96A7B",
          "name": "Rose"
        },
        {
          "hex": "#7A1F2B",
          "name": "Burgundy"
        },
        {
          "hex": "#B3262E",
          "name": "Red"
        },
        {
          "hex": "#A64B2A",
          "name": "Rust"
        },
        {
          "hex": "#B85C38",
          "name": "Terracotta"
        },
        {
          "hex": "#C99A2E",
          "name": "Mustard"
        },
        {
          "hex": "#E3A21A",
          "name": "Saffron"
        },
        {
          "hex": "#6B7A4A",
          "name": "Olive"
        },
        {
          "hex": "#9CAF88",
          "name": "Sage"
        },
        {
          "hex": "#2F4F3A",
          "name": "Forest"
        },
        {
          "hex": "#2A6F77",
          "name": "Teal"
        },
        {
          "hex": "#8DB4D6",
          "name": "Sky blue"
        },
        {
          "hex": "#24364B",
          "name": "Navy"
        },
        {
          "hex": "#F2EDE4",
          "name": "Ivory"
        },
        {
          "hex": "#3A3A38",
          "name": "Charcoal"
        },
        {
          "hex": "#1F1F1D",
          "name": "Black"
        }
      ],
      "items": {
        "$ref": "#/components/schemas/PaletteSwatch"
      },
      "title": "Colour Choices",
      "type": "array"
    },
    "contrast": {
      "enum": [
        "low",
        "medium",
        "high"
      ],
      "title": "Contrast",
      "type": "string"
    },
    "lightness": {
      "title": "Lightness",
      "type": "integer"
    },
    "liked_colours": {
      "default": [],
      "items": {
        "type": "string"
      },
      "title": "Liked Colours",
      "type": "array"
    },
    "metals": {
      "items": {
        "type": "string"
      },
      "title": "Metals",
      "type": "array"
    },
    "neutrals": {
      "items": {
        "$ref": "#/components/schemas/PaletteSwatch"
      },
      "title": "Neutrals",
      "type": "array"
    },
    "photo_skin_hex": {
      "anyOf": [
        {
          "type": "string"
        },
        {
          "type": "null"
        }
      ],
      "title": "Photo Skin Hex"
    },
    "season": {
      "title": "Season",
      "type": "string"
    },
    "skin_hex": {
      "title": "Skin Hex",
      "type": "string"
    },
    "source": {
      "enum": [
        "default",
        "manual",
        "photo"
      ],
      "title": "Source",
      "type": "string"
    },
    "undertone": {
      "enum": [
        "warm",
        "cool",
        "neutral",
        "uncertain"
      ],
      "title": "Undertone",
      "type": "string"
    },
    "updated_at": {
      "title": "Updated At",
      "type": "string"
    }
  },
  "required": [
    "undertone",
    "lightness",
    "contrast",
    "season",
    "best_colours",
    "neutrals",
    "avoid_colours",
    "metals",
    "source",
    "skin_hex",
    "updated_at"
  ],
  "title": "PaletteResponse",
  "type": "object"
}
```

### PaletteSwatch

```json
{
  "properties": {
    "hex": {
      "title": "Hex",
      "type": "string"
    },
    "name": {
      "title": "Name",
      "type": "string"
    }
  },
  "required": [
    "name",
    "hex"
  ],
  "title": "PaletteSwatch",
  "type": "object"
}
```

### PaletteUpdateRequest

```json
{
  "additionalProperties": false,
  "properties": {
    "contrast": {
      "default": "medium",
      "enum": [
        "low",
        "medium",
        "high"
      ],
      "title": "Contrast",
      "type": "string"
    },
    "lightness": {
      "default": 50,
      "maximum": 100.0,
      "minimum": 0.0,
      "title": "Lightness",
      "type": "integer"
    },
    "photo_skin_hex": {
      "anyOf": [
        {
          "pattern": "^#[0-9A-Fa-f]{6}$",
          "type": "string"
        },
        {
          "type": "null"
        }
      ],
      "title": "Photo Skin Hex"
    },
    "source": {
      "default": "manual",
      "enum": [
        "manual",
        "photo"
      ],
      "title": "Source",
      "type": "string"
    },
    "undertone": {
      "default": "neutral",
      "enum": [
        "warm",
        "cool",
        "neutral",
        "uncertain"
      ],
      "title": "Undertone",
      "type": "string"
    }
  },
  "title": "PaletteUpdateRequest",
  "type": "object"
}
```

### PersonalCatalogResponse

```json
{
  "properties": {
    "catalog_total": {
      "title": "Catalog Total",
      "type": "integer"
    },
    "items": {
      "items": {
        "$ref": "#/components/schemas/PersonalProduct"
      },
      "title": "Items",
      "type": "array"
    },
    "others": {
      "items": {
        "$ref": "#/components/schemas/PersonalProduct"
      },
      "title": "Others",
      "type": "array"
    },
    "outfits": {
      "items": {
        "$ref": "#/components/schemas/OutfitIdea"
      },
      "title": "Outfits",
      "type": "array"
    },
    "personal": {
      "$ref": "#/components/schemas/PersonalProfile"
    },
    "total": {
      "title": "Total",
      "type": "integer"
    }
  },
  "required": [
    "items",
    "others",
    "total",
    "catalog_total",
    "personal",
    "outfits"
  ],
  "title": "PersonalCatalogResponse",
  "type": "object"
}
```

### PersonalMatch

```json
{
  "properties": {
    "colour": {
      "anyOf": [
        {
          "type": "string"
        },
        {
          "type": "null"
        }
      ],
      "title": "Colour"
    },
    "colour_reason": {
      "anyOf": [
        {
          "enum": [
            "liked",
            "suits"
          ],
          "type": "string"
        },
        {
          "type": "null"
        }
      ],
      "title": "Colour Reason"
    },
    "style": {
      "anyOf": [
        {
          "type": "string"
        },
        {
          "type": "null"
        }
      ],
      "title": "Style"
    },
    "your_size": {
      "anyOf": [
        {
          "type": "string"
        },
        {
          "type": "null"
        }
      ],
      "title": "Your Size"
    }
  },
  "title": "PersonalMatch",
  "type": "object"
}
```

### PersonalProduct

```json
{
  "properties": {
    "brand": {
      "title": "Brand",
      "type": "string"
    },
    "brand_id": {
      "title": "Brand Id",
      "type": "string"
    },
    "category": {
      "title": "Category",
      "type": "string"
    },
    "colours": {
      "items": {
        "$ref": "#/components/schemas/ColourResponse"
      },
      "title": "Colours",
      "type": "array"
    },
    "currency": {
      "title": "Currency",
      "type": "string"
    },
    "description": {
      "default": "",
      "title": "Description",
      "type": "string"
    },
    "id": {
      "title": "Id",
      "type": "string"
    },
    "image_url": {
      "title": "Image Url",
      "type": "string"
    },
    "is_exclusive": {
      "default": false,
      "title": "Is Exclusive",
      "type": "boolean"
    },
    "is_sample": {
      "title": "Is Sample",
      "type": "boolean"
    },
    "location": {
      "title": "Location",
      "type": "string"
    },
    "match": {
      "$ref": "#/components/schemas/PersonalMatch"
    },
    "name": {
      "title": "Name",
      "type": "string"
    },
    "outlet": {
      "title": "Outlet",
      "type": "string"
    },
    "place": {
      "default": 8,
      "title": "Place",
      "type": "integer"
    },
    "price_minor": {
      "title": "Price Minor",
      "type": "integer"
    },
    "sample_notice": {
      "title": "Sample Notice",
      "type": "string"
    },
    "seller_id": {
      "title": "Seller Id",
      "type": "string"
    },
    "seller_name": {
      "title": "Seller Name",
      "type": "string"
    },
    "sizes": {
      "items": {
        "type": "string"
      },
      "title": "Sizes",
      "type": "array"
    },
    "stock": {
      "title": "Stock",
      "type": "integer"
    },
    "style_tags": {
      "items": {
        "type": "string"
      },
      "title": "Style Tags",
      "type": "array"
    },
    "worn": {
      "default": "unknown",
      "enum": [
        "top",
        "layer",
        "bottom",
        "full",
        "extra",
        "unknown"
      ],
      "title": "Worn",
      "type": "string"
    }
  },
  "required": [
    "id",
    "name",
    "brand_id",
    "brand",
    "category",
    "style_tags",
    "colours",
    "sizes",
    "price_minor",
    "currency",
    "stock",
    "image_url",
    "outlet",
    "location",
    "seller_id",
    "seller_name",
    "is_sample",
    "sample_notice",
    "match"
  ],
  "title": "PersonalProduct",
  "type": "object"
}
```

### PersonalProfile

```json
{
  "properties": {
    "has_colours": {
      "title": "Has Colours",
      "type": "boolean"
    },
    "has_measurements": {
      "title": "Has Measurements",
      "type": "boolean"
    },
    "liked_colours": {
      "default": [],
      "items": {
        "type": "string"
      },
      "title": "Liked Colours",
      "type": "array"
    },
    "season": {
      "anyOf": [
        {
          "type": "string"
        },
        {
          "type": "null"
        }
      ],
      "title": "Season"
    },
    "skin_hex": {
      "anyOf": [
        {
          "type": "string"
        },
        {
          "type": "null"
        }
      ],
      "title": "Skin Hex"
    },
    "styles": {
      "default": [],
      "items": {
        "type": "string"
      },
      "title": "Styles",
      "type": "array"
    }
  },
  "required": [
    "has_colours",
    "has_measurements"
  ],
  "title": "PersonalProfile",
  "type": "object"
}
```

### PersonalThriftListing

```json
{
  "properties": {
    "archived_at": {
      "anyOf": [
        {
          "format": "date-time",
          "type": "string"
        },
        {
          "type": "null"
        }
      ],
      "title": "Archived At"
    },
    "category": {
      "title": "Category",
      "type": "string"
    },
    "condition": {
      "title": "Condition",
      "type": "string"
    },
    "created_at": {
      "format": "date-time",
      "title": "Created At",
      "type": "string"
    },
    "currency": {
      "title": "Currency",
      "type": "string"
    },
    "description": {
      "title": "Description",
      "type": "string"
    },
    "garment_image_id": {
      "title": "Garment Image Id",
      "type": "string"
    },
    "id": {
      "title": "Id",
      "type": "string"
    },
    "image_url": {
      "title": "Image Url",
      "type": "string"
    },
    "match": {
      "$ref": "#/components/schemas/PersonalMatch"
    },
    "moderation_reason": {
      "title": "Moderation Reason",
      "type": "string"
    },
    "moderation_status": {
      "title": "Moderation Status",
      "type": "string"
    },
    "picture_by_ai": {
      "default": false,
      "title": "Picture By Ai",
      "type": "boolean"
    },
    "place": {
      "default": 8,
      "title": "Place",
      "type": "integer"
    },
    "price_minor": {
      "title": "Price Minor",
      "type": "integer"
    },
    "ratings": {
      "anyOf": [
        {
          "$ref": "#/components/schemas/ThriftRatings"
        },
        {
          "type": "null"
        }
      ]
    },
    "seller_id": {
      "title": "Seller Id",
      "type": "string"
    },
    "seller_name": {
      "title": "Seller Name",
      "type": "string"
    },
    "size": {
      "title": "Size",
      "type": "string"
    },
    "sold_at": {
      "anyOf": [
        {
          "format": "date-time",
          "type": "string"
        },
        {
          "type": "null"
        }
      ],
      "title": "Sold At"
    },
    "status": {
      "title": "Status",
      "type": "string"
    },
    "stock": {
      "title": "Stock",
      "type": "integer"
    },
    "style_tags": {
      "items": {
        "type": "string"
      },
      "title": "Style Tags",
      "type": "array"
    },
    "title": {
      "title": "Title",
      "type": "string"
    },
    "updated_at": {
      "format": "date-time",
      "title": "Updated At",
      "type": "string"
    },
    "worn": {
      "default": "unknown",
      "enum": [
        "top",
        "layer",
        "bottom",
        "full",
        "extra",
        "unknown"
      ],
      "title": "Worn",
      "type": "string"
    }
  },
  "required": [
    "id",
    "title",
    "description",
    "category",
    "condition",
    "size",
    "style_tags",
    "price_minor",
    "currency",
    "stock",
    "status",
    "moderation_status",
    "moderation_reason",
    "garment_image_id",
    "image_url",
    "seller_id",
    "seller_name",
    "created_at",
    "updated_at",
    "match"
  ],
  "title": "PersonalThriftListing",
  "type": "object"
}
```

### PersonalThriftResponse

```json
{
  "properties": {
    "facets": {
      "$ref": "#/components/schemas/ThriftFacets"
    },
    "items": {
      "items": {
        "$ref": "#/components/schemas/PersonalThriftListing"
      },
      "title": "Items",
      "type": "array"
    },
    "total": {
      "title": "Total",
      "type": "integer"
    }
  },
  "required": [
    "items",
    "total",
    "facets"
  ],
  "title": "PersonalThriftResponse",
  "type": "object"
}
```

### PhotoDeleteResponse

```json
{
  "properties": {
    "deleted": {
      "title": "Deleted",
      "type": "boolean"
    },
    "id": {
      "title": "Id",
      "type": "string"
    }
  },
  "required": [
    "deleted",
    "id"
  ],
  "title": "PhotoDeleteResponse",
  "type": "object"
}
```

### PhotoListResponse

```json
{
  "properties": {
    "items": {
      "items": {
        "$ref": "#/components/schemas/PhotoResponse"
      },
      "title": "Items",
      "type": "array"
    }
  },
  "required": [
    "items"
  ],
  "title": "PhotoListResponse",
  "type": "object"
}
```

### PhotoResponse

```json
{
  "properties": {
    "content_type": {
      "title": "Content Type",
      "type": "string"
    },
    "created_at": {
      "format": "date-time",
      "title": "Created At",
      "type": "string"
    },
    "expires_at": {
      "format": "date-time",
      "title": "Expires At",
      "type": "string"
    },
    "height": {
      "title": "Height",
      "type": "integer"
    },
    "id": {
      "title": "Id",
      "type": "string"
    },
    "size_bytes": {
      "title": "Size Bytes",
      "type": "integer"
    },
    "url": {
      "title": "Url",
      "type": "string"
    },
    "width": {
      "title": "Width",
      "type": "integer"
    }
  },
  "required": [
    "id",
    "url",
    "expires_at",
    "content_type",
    "width",
    "height",
    "size_bytes",
    "created_at"
  ],
  "title": "PhotoResponse",
  "type": "object"
}
```

### PictureDetails

```json
{
  "description": "What the member entered that went into this picture.",
  "properties": {
    "chest_cm": {
      "anyOf": [
        {
          "type": "integer"
        },
        {
          "type": "null"
        }
      ],
      "title": "Chest Cm"
    },
    "frame": {
      "anyOf": [
        {
          "enum": [
            "women",
            "men",
            "neutral"
          ],
          "type": "string"
        },
        {
          "type": "null"
        }
      ],
      "title": "Frame"
    },
    "height_cm": {
      "anyOf": [
        {
          "type": "integer"
        },
        {
          "type": "null"
        }
      ],
      "title": "Height Cm"
    },
    "hips_cm": {
      "anyOf": [
        {
          "type": "integer"
        },
        {
          "type": "null"
        }
      ],
      "title": "Hips Cm"
    },
    "skin_hex": {
      "anyOf": [
        {
          "type": "string"
        },
        {
          "type": "null"
        }
      ],
      "title": "Skin Hex"
    },
    "waist_cm": {
      "anyOf": [
        {
          "type": "integer"
        },
        {
          "type": "null"
        }
      ],
      "title": "Waist Cm"
    }
  },
  "title": "PictureDetails",
  "type": "object"
}
```

### ProductResponse

```json
{
  "properties": {
    "brand": {
      "title": "Brand",
      "type": "string"
    },
    "brand_id": {
      "title": "Brand Id",
      "type": "string"
    },
    "category": {
      "title": "Category",
      "type": "string"
    },
    "colours": {
      "items": {
        "$ref": "#/components/schemas/ColourResponse"
      },
      "title": "Colours",
      "type": "array"
    },
    "currency": {
      "title": "Currency",
      "type": "string"
    },
    "description": {
      "default": "",
      "title": "Description",
      "type": "string"
    },
    "id": {
      "title": "Id",
      "type": "string"
    },
    "image_url": {
      "title": "Image Url",
      "type": "string"
    },
    "is_exclusive": {
      "default": false,
      "title": "Is Exclusive",
      "type": "boolean"
    },
    "is_sample": {
      "title": "Is Sample",
      "type": "boolean"
    },
    "location": {
      "title": "Location",
      "type": "string"
    },
    "name": {
      "title": "Name",
      "type": "string"
    },
    "outlet": {
      "title": "Outlet",
      "type": "string"
    },
    "place": {
      "default": 8,
      "title": "Place",
      "type": "integer"
    },
    "price_minor": {
      "title": "Price Minor",
      "type": "integer"
    },
    "sample_notice": {
      "title": "Sample Notice",
      "type": "string"
    },
    "seller_id": {
      "title": "Seller Id",
      "type": "string"
    },
    "seller_name": {
      "title": "Seller Name",
      "type": "string"
    },
    "sizes": {
      "items": {
        "type": "string"
      },
      "title": "Sizes",
      "type": "array"
    },
    "stock": {
      "title": "Stock",
      "type": "integer"
    },
    "style_tags": {
      "items": {
        "type": "string"
      },
      "title": "Style Tags",
      "type": "array"
    },
    "worn": {
      "default": "unknown",
      "enum": [
        "top",
        "layer",
        "bottom",
        "full",
        "extra",
        "unknown"
      ],
      "title": "Worn",
      "type": "string"
    }
  },
  "required": [
    "id",
    "name",
    "brand_id",
    "brand",
    "category",
    "style_tags",
    "colours",
    "sizes",
    "price_minor",
    "currency",
    "stock",
    "image_url",
    "outlet",
    "location",
    "seller_id",
    "seller_name",
    "is_sample",
    "sample_notice"
  ],
  "title": "ProductResponse",
  "type": "object"
}
```

### ProductWrite

```json
{
  "properties": {
    "category": {
      "maxLength": 60,
      "minLength": 1,
      "title": "Category",
      "type": "string"
    },
    "colours": {
      "items": {
        "$ref": "#/components/schemas/ColourInput"
      },
      "maxItems": 5,
      "title": "Colours",
      "type": "array"
    },
    "description": {
      "default": "",
      "maxLength": 2000,
      "title": "Description",
      "type": "string"
    },
    "garment_image_id": {
      "maxLength": 80,
      "minLength": 1,
      "title": "Garment Image Id",
      "type": "string"
    },
    "location": {
      "default": "Not specified",
      "maxLength": 120,
      "minLength": 1,
      "title": "Location",
      "type": "string"
    },
    "name": {
      "maxLength": 120,
      "minLength": 1,
      "title": "Name",
      "type": "string"
    },
    "outlet": {
      "default": "Seller listing",
      "maxLength": 120,
      "minLength": 1,
      "title": "Outlet",
      "type": "string"
    },
    "price_minor": {
      "exclusiveMinimum": 0.0,
      "maximum": 1000000000.0,
      "title": "Price Minor",
      "type": "integer"
    },
    "sizes": {
      "items": {
        "type": "string"
      },
      "maxItems": 12,
      "minItems": 1,
      "title": "Sizes",
      "type": "array"
    },
    "stock": {
      "maximum": 9999.0,
      "minimum": 0.0,
      "title": "Stock",
      "type": "integer"
    },
    "style_tags": {
      "items": {
        "type": "string"
      },
      "maxItems": 4,
      "title": "Style Tags",
      "type": "array"
    }
  },
  "required": [
    "name",
    "category",
    "sizes",
    "price_minor",
    "stock",
    "garment_image_id"
  ],
  "title": "ProductWrite",
  "type": "object"
}
```

### ProfileResponse

```json
{
  "properties": {
    "chest_cm": {
      "anyOf": [
        {
          "type": "number"
        },
        {
          "type": "null"
        }
      ],
      "title": "Chest Cm"
    },
    "consent_analytics": {
      "default": false,
      "title": "Consent Analytics",
      "type": "boolean"
    },
    "consent_photo_processing": {
      "default": false,
      "title": "Consent Photo Processing",
      "type": "boolean"
    },
    "created_at": {
      "anyOf": [
        {
          "format": "date-time",
          "type": "string"
        },
        {
          "type": "null"
        }
      ],
      "title": "Created At"
    },
    "default_budget_minor": {
      "anyOf": [
        {
          "type": "integer"
        },
        {
          "type": "null"
        }
      ],
      "title": "Default Budget Minor"
    },
    "email": {
      "anyOf": [
        {
          "type": "string"
        },
        {
          "type": "null"
        }
      ],
      "title": "Email"
    },
    "full_name": {
      "anyOf": [
        {
          "type": "string"
        },
        {
          "type": "null"
        }
      ],
      "title": "Full Name"
    },
    "gender_presentation": {
      "anyOf": [
        {
          "enum": [
            "feminine",
            "masculine",
            "androgynous",
            "unspecified"
          ],
          "type": "string"
        },
        {
          "type": "null"
        }
      ],
      "title": "Gender Presentation"
    },
    "height_cm": {
      "anyOf": [
        {
          "type": "number"
        },
        {
          "type": "null"
        }
      ],
      "title": "Height Cm"
    },
    "hips_cm": {
      "anyOf": [
        {
          "type": "number"
        },
        {
          "type": "null"
        }
      ],
      "title": "Hips Cm"
    },
    "inseam_cm": {
      "anyOf": [
        {
          "type": "number"
        },
        {
          "type": "null"
        }
      ],
      "title": "Inseam Cm"
    },
    "shoulder_cm": {
      "anyOf": [
        {
          "type": "number"
        },
        {
          "type": "null"
        }
      ],
      "title": "Shoulder Cm"
    },
    "style_preferences": {
      "items": {
        "type": "string"
      },
      "title": "Style Preferences",
      "type": "array"
    },
    "uid": {
      "title": "Uid",
      "type": "string"
    },
    "updated_at": {
      "anyOf": [
        {
          "format": "date-time",
          "type": "string"
        },
        {
          "type": "null"
        }
      ],
      "title": "Updated At"
    },
    "usual_bottom_size": {
      "anyOf": [
        {
          "type": "string"
        },
        {
          "type": "null"
        }
      ],
      "title": "Usual Bottom Size"
    },
    "usual_shoe_size_eu": {
      "anyOf": [
        {
          "type": "number"
        },
        {
          "type": "null"
        }
      ],
      "title": "Usual Shoe Size Eu"
    },
    "usual_top_size": {
      "anyOf": [
        {
          "type": "string"
        },
        {
          "type": "null"
        }
      ],
      "title": "Usual Top Size"
    },
    "waist_cm": {
      "anyOf": [
        {
          "type": "number"
        },
        {
          "type": "null"
        }
      ],
      "title": "Waist Cm"
    },
    "weight_kg": {
      "anyOf": [
        {
          "type": "number"
        },
        {
          "type": "null"
        }
      ],
      "title": "Weight Kg"
    }
  },
  "required": [
    "uid"
  ],
  "title": "ProfileResponse",
  "type": "object"
}
```

### ProfileUpdate

```json
{
  "additionalProperties": false,
  "description": "Full profile upsert. Inputs may be imperial but are stored normalised to metric.",
  "properties": {
    "chest_cm": {
      "anyOf": [
        {
          "maximum": 200.0,
          "minimum": 50.0,
          "type": "number"
        },
        {
          "type": "null"
        }
      ],
      "title": "Chest Cm"
    },
    "consent_analytics": {
      "default": false,
      "title": "Consent Analytics",
      "type": "boolean"
    },
    "consent_photo_processing": {
      "default": false,
      "title": "Consent Photo Processing",
      "type": "boolean"
    },
    "default_budget_minor": {
      "anyOf": [
        {
          "maximum": 1000000000.0,
          "minimum": 0.0,
          "type": "integer"
        },
        {
          "type": "null"
        }
      ],
      "title": "Default Budget Minor"
    },
    "full_name": {
      "anyOf": [
        {
          "maxLength": 80,
          "type": "string"
        },
        {
          "type": "null"
        }
      ],
      "title": "Full Name"
    },
    "gender_presentation": {
      "anyOf": [
        {
          "enum": [
            "feminine",
            "masculine",
            "androgynous",
            "unspecified"
          ],
          "type": "string"
        },
        {
          "type": "null"
        }
      ],
      "title": "Gender Presentation"
    },
    "height_unit": {
      "default": "cm",
      "enum": [
        "cm",
        "in"
      ],
      "title": "Height Unit",
      "type": "string"
    },
    "height_value": {
      "anyOf": [
        {
          "exclusiveMinimum": 0.0,
          "type": "number"
        },
        {
          "type": "null"
        }
      ],
      "title": "Height Value"
    },
    "hips_cm": {
      "anyOf": [
        {
          "maximum": 220.0,
          "minimum": 50.0,
          "type": "number"
        },
        {
          "type": "null"
        }
      ],
      "title": "Hips Cm"
    },
    "inseam_cm": {
      "anyOf": [
        {
          "maximum": 130.0,
          "minimum": 40.0,
          "type": "number"
        },
        {
          "type": "null"
        }
      ],
      "title": "Inseam Cm"
    },
    "shoulder_cm": {
      "anyOf": [
        {
          "maximum": 90.0,
          "minimum": 25.0,
          "type": "number"
        },
        {
          "type": "null"
        }
      ],
      "title": "Shoulder Cm"
    },
    "style_preferences": {
      "items": {
        "type": "string"
      },
      "maxItems": 20,
      "title": "Style Preferences",
      "type": "array"
    },
    "usual_bottom_size": {
      "anyOf": [
        {
          "maxLength": 12,
          "type": "string"
        },
        {
          "type": "null"
        }
      ],
      "title": "Usual Bottom Size"
    },
    "usual_shoe_size_eu": {
      "anyOf": [
        {
          "maximum": 55.0,
          "minimum": 30.0,
          "type": "number"
        },
        {
          "type": "null"
        }
      ],
      "title": "Usual Shoe Size Eu"
    },
    "usual_top_size": {
      "anyOf": [
        {
          "maxLength": 12,
          "type": "string"
        },
        {
          "type": "null"
        }
      ],
      "title": "Usual Top Size"
    },
    "waist_cm": {
      "anyOf": [
        {
          "maximum": 200.0,
          "minimum": 40.0,
          "type": "number"
        },
        {
          "type": "null"
        }
      ],
      "title": "Waist Cm"
    },
    "weight_unit": {
      "default": "kg",
      "enum": [
        "kg",
        "lb"
      ],
      "title": "Weight Unit",
      "type": "string"
    },
    "weight_value": {
      "anyOf": [
        {
          "exclusiveMinimum": 0.0,
          "type": "number"
        },
        {
          "type": "null"
        }
      ],
      "title": "Weight Value"
    }
  },
  "title": "ProfileUpdate",
  "type": "object"
}
```

### RankedSize

```json
{
  "properties": {
    "score": {
      "title": "Score",
      "type": "number"
    },
    "size": {
      "title": "Size",
      "type": "string"
    }
  },
  "required": [
    "size",
    "score"
  ],
  "title": "RankedSize",
  "type": "object"
}
```

### SaleListResponse

```json
{
  "properties": {
    "items": {
      "items": {
        "$ref": "#/components/schemas/SaleRecord"
      },
      "title": "Items",
      "type": "array"
    }
  },
  "required": [
    "items"
  ],
  "title": "SaleListResponse",
  "type": "object"
}
```

### SaleRecord

```json
{
  "description": "One order as its seller sees it: only their own pieces, never who bought them.",
  "properties": {
    "created_at": {
      "title": "Created At",
      "type": "string"
    },
    "currency": {
      "default": "PKR",
      "title": "Currency",
      "type": "string"
    },
    "id": {
      "title": "Id",
      "type": "string"
    },
    "items": {
      "items": {
        "$ref": "#/components/schemas/OrderItemRecord"
      },
      "title": "Items",
      "type": "array"
    },
    "order_type": {
      "title": "Order Type",
      "type": "string"
    },
    "status": {
      "title": "Status",
      "type": "string"
    },
    "total_minor": {
      "title": "Total Minor",
      "type": "integer"
    }
  },
  "required": [
    "id",
    "order_type",
    "status",
    "items",
    "total_minor",
    "created_at"
  ],
  "title": "SaleRecord",
  "type": "object"
}
```

### SellerProductListResponse

```json
{
  "properties": {
    "items": {
      "items": {
        "$ref": "#/components/schemas/SellerProductResponse"
      },
      "title": "Items",
      "type": "array"
    }
  },
  "required": [
    "items"
  ],
  "title": "SellerProductListResponse",
  "type": "object"
}
```

### SellerProductResponse

```json
{
  "properties": {
    "archived_at": {
      "anyOf": [
        {
          "format": "date-time",
          "type": "string"
        },
        {
          "type": "null"
        }
      ],
      "title": "Archived At"
    },
    "brand": {
      "title": "Brand",
      "type": "string"
    },
    "brand_id": {
      "title": "Brand Id",
      "type": "string"
    },
    "category": {
      "title": "Category",
      "type": "string"
    },
    "colours": {
      "items": {
        "$ref": "#/components/schemas/ColourResponse"
      },
      "title": "Colours",
      "type": "array"
    },
    "created_at": {
      "format": "date-time",
      "title": "Created At",
      "type": "string"
    },
    "currency": {
      "title": "Currency",
      "type": "string"
    },
    "description": {
      "title": "Description",
      "type": "string"
    },
    "garment_image_id": {
      "title": "Garment Image Id",
      "type": "string"
    },
    "id": {
      "title": "Id",
      "type": "string"
    },
    "image_url": {
      "title": "Image Url",
      "type": "string"
    },
    "is_exclusive": {
      "default": false,
      "title": "Is Exclusive",
      "type": "boolean"
    },
    "is_sample": {
      "title": "Is Sample",
      "type": "boolean"
    },
    "location": {
      "title": "Location",
      "type": "string"
    },
    "name": {
      "title": "Name",
      "type": "string"
    },
    "outlet": {
      "title": "Outlet",
      "type": "string"
    },
    "place": {
      "default": 8,
      "title": "Place",
      "type": "integer"
    },
    "price_minor": {
      "title": "Price Minor",
      "type": "integer"
    },
    "sample_notice": {
      "title": "Sample Notice",
      "type": "string"
    },
    "seller_id": {
      "title": "Seller Id",
      "type": "string"
    },
    "seller_name": {
      "title": "Seller Name",
      "type": "string"
    },
    "sizes": {
      "items": {
        "type": "string"
      },
      "title": "Sizes",
      "type": "array"
    },
    "status": {
      "title": "Status",
      "type": "string"
    },
    "stock": {
      "title": "Stock",
      "type": "integer"
    },
    "style_tags": {
      "items": {
        "type": "string"
      },
      "title": "Style Tags",
      "type": "array"
    },
    "updated_at": {
      "format": "date-time",
      "title": "Updated At",
      "type": "string"
    },
    "worn": {
      "default": "unknown",
      "enum": [
        "top",
        "layer",
        "bottom",
        "full",
        "extra",
        "unknown"
      ],
      "title": "Worn",
      "type": "string"
    }
  },
  "required": [
    "id",
    "name",
    "description",
    "brand_id",
    "brand",
    "category",
    "style_tags",
    "colours",
    "sizes",
    "price_minor",
    "currency",
    "stock",
    "image_url",
    "outlet",
    "location",
    "seller_id",
    "seller_name",
    "is_sample",
    "sample_notice",
    "status",
    "garment_image_id",
    "created_at",
    "updated_at"
  ],
  "title": "SellerProductResponse",
  "type": "object"
}
```

### SizeRecommendationResponse

```json
{
  "properties": {
    "category": {
      "title": "Category",
      "type": "string"
    },
    "chart_note": {
      "default": "Based on a general size guide, not a brand's official chart.",
      "title": "Chart Note",
      "type": "string"
    },
    "confidence": {
      "title": "Confidence",
      "type": "number"
    },
    "fit_note": {
      "title": "Fit Note",
      "type": "string"
    },
    "fit_type": {
      "enum": [
        "slim",
        "regular",
        "relaxed"
      ],
      "title": "Fit Type",
      "type": "string"
    },
    "missing_measurements": {
      "items": {
        "type": "string"
      },
      "title": "Missing Measurements",
      "type": "array"
    },
    "ranked_sizes": {
      "items": {
        "$ref": "#/components/schemas/RankedSize"
      },
      "title": "Ranked Sizes",
      "type": "array"
    },
    "recommended_size": {
      "anyOf": [
        {
          "type": "string"
        },
        {
          "type": "null"
        }
      ],
      "title": "Recommended Size"
    }
  },
  "required": [
    "category",
    "fit_type",
    "recommended_size",
    "ranked_sizes",
    "fit_note",
    "confidence",
    "missing_measurements"
  ],
  "title": "SizeRecommendationResponse",
  "type": "object"
}
```

### StylistItem

```json
{
  "properties": {
    "brand": {
      "title": "Brand",
      "type": "string"
    },
    "category": {
      "title": "Category",
      "type": "string"
    },
    "colours": {
      "items": {
        "type": "string"
      },
      "title": "Colours",
      "type": "array"
    },
    "id": {
      "title": "Id",
      "type": "string"
    },
    "image_url": {
      "title": "Image Url",
      "type": "string"
    },
    "name": {
      "title": "Name",
      "type": "string"
    },
    "price_minor": {
      "title": "Price Minor",
      "type": "integer"
    },
    "reason": {
      "title": "Reason",
      "type": "string"
    },
    "sizes": {
      "items": {
        "type": "string"
      },
      "title": "Sizes",
      "type": "array"
    }
  },
  "required": [
    "id",
    "name",
    "brand",
    "category",
    "price_minor",
    "image_url",
    "colours",
    "sizes",
    "reason"
  ],
  "title": "StylistItem",
  "type": "object"
}
```

### StylistRequest

```json
{
  "additionalProperties": false,
  "properties": {
    "max_price_minor": {
      "anyOf": [
        {
          "exclusiveMinimum": 0.0,
          "type": "integer"
        },
        {
          "type": "null"
        }
      ],
      "title": "Max Price Minor"
    },
    "message": {
      "maxLength": 500,
      "minLength": 2,
      "title": "Message",
      "type": "string"
    },
    "source": {
      "default": "idea",
      "enum": [
        "idea",
        "wardrobe",
        "shop"
      ],
      "title": "Source",
      "type": "string"
    }
  },
  "required": [
    "message"
  ],
  "title": "StylistRequest",
  "type": "object"
}
```

### StylistResponse

```json
{
  "properties": {
    "advice": {
      "title": "Advice",
      "type": "string"
    },
    "budget_minor": {
      "anyOf": [
        {
          "type": "integer"
        },
        {
          "type": "null"
        }
      ],
      "title": "Budget Minor"
    },
    "colours": {
      "default": [],
      "items": {
        "$ref": "#/components/schemas/PaletteSwatch"
      },
      "title": "Colours",
      "type": "array"
    },
    "design": {
      "anyOf": [
        {
          "$ref": "#/components/schemas/DesignSketchResponse"
        },
        {
          "type": "null"
        }
      ]
    },
    "idea": {
      "anyOf": [
        {
          "type": "string"
        },
        {
          "type": "null"
        }
      ],
      "title": "Idea"
    },
    "items": {
      "items": {
        "$ref": "#/components/schemas/StylistItem"
      },
      "title": "Items",
      "type": "array"
    },
    "show_on_me": {
      "default": false,
      "title": "Show On Me",
      "type": "boolean"
    },
    "used_palette": {
      "default": false,
      "title": "Used Palette",
      "type": "boolean"
    },
    "wardrobe": {
      "default": [],
      "items": {
        "$ref": "#/components/schemas/WardrobePick"
      },
      "title": "Wardrobe",
      "type": "array"
    }
  },
  "required": [
    "advice",
    "items"
  ],
  "title": "StylistResponse",
  "type": "object"
}
```

### TailorOrderRequest

```json
{
  "additionalProperties": false,
  "properties": {
    "budget_pkr": {
      "exclusiveMinimum": 0.0,
      "maximum": 10000000.0,
      "title": "Budget Pkr",
      "type": "integer"
    },
    "garment_type": {
      "maxLength": 100,
      "minLength": 2,
      "title": "Garment Type",
      "type": "string"
    },
    "measurements_note": {
      "default": "",
      "maxLength": 500,
      "title": "Measurements Note",
      "type": "string"
    }
  },
  "required": [
    "garment_type",
    "budget_pkr"
  ],
  "title": "TailorOrderRequest",
  "type": "object"
}
```

### TailorOrderResponse

```json
{
  "properties": {
    "created_at": {
      "title": "Created At",
      "type": "string"
    },
    "email_sent": {
      "title": "Email Sent",
      "type": "boolean"
    },
    "id": {
      "title": "Id",
      "type": "string"
    },
    "status": {
      "title": "Status",
      "type": "string"
    }
  },
  "required": [
    "id",
    "status",
    "email_sent",
    "created_at"
  ],
  "title": "TailorOrderResponse",
  "type": "object"
}
```

### TailorRequestList

```json
{
  "properties": {
    "items": {
      "items": {
        "$ref": "#/components/schemas/TailorRequestRecord"
      },
      "title": "Items",
      "type": "array"
    }
  },
  "required": [
    "items"
  ],
  "title": "TailorRequestList",
  "type": "object"
}
```

### TailorRequestRecord

```json
{
  "properties": {
    "budget_pkr": {
      "title": "Budget Pkr",
      "type": "integer"
    },
    "created_at": {
      "title": "Created At",
      "type": "string"
    },
    "garment_type": {
      "title": "Garment Type",
      "type": "string"
    },
    "id": {
      "title": "Id",
      "type": "string"
    },
    "measurements_note": {
      "title": "Measurements Note",
      "type": "string"
    },
    "status": {
      "title": "Status",
      "type": "string"
    }
  },
  "required": [
    "id",
    "garment_type",
    "measurements_note",
    "budget_pkr",
    "status",
    "created_at"
  ],
  "title": "TailorRequestRecord",
  "type": "object"
}
```

### ThriftCatalogResponse

```json
{
  "properties": {
    "facets": {
      "$ref": "#/components/schemas/ThriftFacets"
    },
    "items": {
      "items": {
        "$ref": "#/components/schemas/ThriftListingResponse"
      },
      "title": "Items",
      "type": "array"
    },
    "total": {
      "title": "Total",
      "type": "integer"
    }
  },
  "required": [
    "items",
    "total",
    "facets"
  ],
  "title": "ThriftCatalogResponse",
  "type": "object"
}
```

### ThriftFacets

```json
{
  "properties": {
    "categories": {
      "items": {
        "type": "string"
      },
      "title": "Categories",
      "type": "array"
    },
    "conditions": {
      "items": {
        "type": "string"
      },
      "title": "Conditions",
      "type": "array"
    },
    "max_price_minor": {
      "title": "Max Price Minor",
      "type": "integer"
    },
    "sizes": {
      "items": {
        "type": "string"
      },
      "title": "Sizes",
      "type": "array"
    },
    "styles": {
      "items": {
        "type": "string"
      },
      "title": "Styles",
      "type": "array"
    }
  },
  "required": [
    "categories",
    "conditions",
    "sizes",
    "styles",
    "max_price_minor"
  ],
  "title": "ThriftFacets",
  "type": "object"
}
```

### ThriftListingResponse

```json
{
  "properties": {
    "archived_at": {
      "anyOf": [
        {
          "format": "date-time",
          "type": "string"
        },
        {
          "type": "null"
        }
      ],
      "title": "Archived At"
    },
    "category": {
      "title": "Category",
      "type": "string"
    },
    "condition": {
      "title": "Condition",
      "type": "string"
    },
    "created_at": {
      "format": "date-time",
      "title": "Created At",
      "type": "string"
    },
    "currency": {
      "title": "Currency",
      "type": "string"
    },
    "description": {
      "title": "Description",
      "type": "string"
    },
    "garment_image_id": {
      "title": "Garment Image Id",
      "type": "string"
    },
    "id": {
      "title": "Id",
      "type": "string"
    },
    "image_url": {
      "title": "Image Url",
      "type": "string"
    },
    "moderation_reason": {
      "title": "Moderation Reason",
      "type": "string"
    },
    "moderation_status": {
      "title": "Moderation Status",
      "type": "string"
    },
    "picture_by_ai": {
      "default": false,
      "title": "Picture By Ai",
      "type": "boolean"
    },
    "place": {
      "default": 8,
      "title": "Place",
      "type": "integer"
    },
    "price_minor": {
      "title": "Price Minor",
      "type": "integer"
    },
    "ratings": {
      "anyOf": [
        {
          "$ref": "#/components/schemas/ThriftRatings"
        },
        {
          "type": "null"
        }
      ]
    },
    "seller_id": {
      "title": "Seller Id",
      "type": "string"
    },
    "seller_name": {
      "title": "Seller Name",
      "type": "string"
    },
    "size": {
      "title": "Size",
      "type": "string"
    },
    "sold_at": {
      "anyOf": [
        {
          "format": "date-time",
          "type": "string"
        },
        {
          "type": "null"
        }
      ],
      "title": "Sold At"
    },
    "status": {
      "title": "Status",
      "type": "string"
    },
    "stock": {
      "title": "Stock",
      "type": "integer"
    },
    "style_tags": {
      "items": {
        "type": "string"
      },
      "title": "Style Tags",
      "type": "array"
    },
    "title": {
      "title": "Title",
      "type": "string"
    },
    "updated_at": {
      "format": "date-time",
      "title": "Updated At",
      "type": "string"
    },
    "worn": {
      "default": "unknown",
      "enum": [
        "top",
        "layer",
        "bottom",
        "full",
        "extra",
        "unknown"
      ],
      "title": "Worn",
      "type": "string"
    }
  },
  "required": [
    "id",
    "title",
    "description",
    "category",
    "condition",
    "size",
    "style_tags",
    "price_minor",
    "currency",
    "stock",
    "status",
    "moderation_status",
    "moderation_reason",
    "garment_image_id",
    "image_url",
    "seller_id",
    "seller_name",
    "created_at",
    "updated_at"
  ],
  "title": "ThriftListingResponse",
  "type": "object"
}
```

### ThriftListingWrite

```json
{
  "properties": {
    "category": {
      "maxLength": 60,
      "minLength": 1,
      "title": "Category",
      "type": "string"
    },
    "condition": {
      "maxLength": 30,
      "minLength": 1,
      "title": "Condition",
      "type": "string"
    },
    "description": {
      "default": "",
      "maxLength": 2000,
      "title": "Description",
      "type": "string"
    },
    "garment_image_id": {
      "maxLength": 80,
      "minLength": 1,
      "title": "Garment Image Id",
      "type": "string"
    },
    "price_minor": {
      "exclusiveMinimum": 0.0,
      "maximum": 1000000000.0,
      "title": "Price Minor",
      "type": "integer"
    },
    "ratings": {
      "anyOf": [
        {
          "$ref": "#/components/schemas/ThriftRatings"
        },
        {
          "type": "null"
        }
      ]
    },
    "size": {
      "maxLength": 10,
      "minLength": 1,
      "title": "Size",
      "type": "string"
    },
    "stock": {
      "default": 1,
      "maximum": 1.0,
      "minimum": 0.0,
      "title": "Stock",
      "type": "integer"
    },
    "style_tags": {
      "items": {
        "type": "string"
      },
      "maxItems": 4,
      "title": "Style Tags",
      "type": "array"
    },
    "title": {
      "maxLength": 120,
      "minLength": 3,
      "title": "Title",
      "type": "string"
    }
  },
  "required": [
    "title",
    "category",
    "condition",
    "size",
    "price_minor",
    "garment_image_id"
  ],
  "title": "ThriftListingWrite",
  "type": "object"
}
```

### ThriftRatings

```json
{
  "description": "How the seller rates the piece, from 1 (worn) to 5 (as new).",
  "properties": {
    "colour": {
      "maximum": 5.0,
      "minimum": 1.0,
      "title": "Colour",
      "type": "integer"
    },
    "fabric": {
      "maximum": 5.0,
      "minimum": 1.0,
      "title": "Fabric",
      "type": "integer"
    },
    "stitching": {
      "maximum": 5.0,
      "minimum": 1.0,
      "title": "Stitching",
      "type": "integer"
    }
  },
  "required": [
    "fabric",
    "colour",
    "stitching"
  ],
  "title": "ThriftRatings",
  "type": "object"
}
```

### ThriftSellerListResponse

```json
{
  "properties": {
    "items": {
      "items": {
        "$ref": "#/components/schemas/ThriftListingResponse"
      },
      "title": "Items",
      "type": "array"
    }
  },
  "required": [
    "items"
  ],
  "title": "ThriftSellerListResponse",
  "type": "object"
}
```

### TryOnRequest

```json
{
  "additionalProperties": false,
  "properties": {
    "adult_confirmed": {
      "default": false,
      "title": "Adult Confirmed",
      "type": "boolean"
    },
    "also": {
      "items": {
        "$ref": "#/components/schemas/OutfitPiece"
      },
      "maxItems": 3,
      "title": "Also",
      "type": "array"
    },
    "avatar_id": {
      "anyOf": [
        {
          "maxLength": 80,
          "type": "string"
        },
        {
          "type": "null"
        }
      ],
      "title": "Avatar Id"
    },
    "garment_id": {
      "default": "",
      "maxLength": 128,
      "title": "Garment Id",
      "type": "string"
    },
    "garment_source": {
      "enum": [
        "product",
        "thrift",
        "wardrobe",
        "idea"
      ],
      "title": "Garment Source",
      "type": "string"
    },
    "idea": {
      "default": "",
      "maxLength": 400,
      "title": "Idea",
      "type": "string"
    },
    "photo_id": {
      "anyOf": [
        {
          "maxLength": 80,
          "type": "string"
        },
        {
          "type": "null"
        }
      ],
      "title": "Photo Id"
    },
    "regenerate": {
      "default": false,
      "title": "Regenerate",
      "type": "boolean"
    }
  },
  "required": [
    "garment_source"
  ],
  "title": "TryOnRequest",
  "type": "object"
}
```

### ValidationError

```json
{
  "properties": {
    "ctx": {
      "title": "Context",
      "type": "object"
    },
    "input": {
      "title": "Input"
    },
    "loc": {
      "items": {
        "anyOf": [
          {
            "type": "string"
          },
          {
            "type": "integer"
          }
        ]
      },
      "title": "Location",
      "type": "array"
    },
    "msg": {
      "title": "Message",
      "type": "string"
    },
    "type": {
      "title": "Error Type",
      "type": "string"
    }
  },
  "required": [
    "loc",
    "msg",
    "type"
  ],
  "title": "ValidationError",
  "type": "object"
}
```

### WalletSummaryResponse

```json
{
  "properties": {
    "balance_minor": {
      "title": "Balance Minor",
      "type": "integer"
    },
    "currency": {
      "default": "PKR",
      "title": "Currency",
      "type": "string"
    },
    "total_credits_minor": {
      "title": "Total Credits Minor",
      "type": "integer"
    },
    "total_debits_minor": {
      "title": "Total Debits Minor",
      "type": "integer"
    }
  },
  "required": [
    "balance_minor",
    "total_credits_minor",
    "total_debits_minor"
  ],
  "title": "WalletSummaryResponse",
  "type": "object"
}
```

### WalletTransactionsResponse

```json
{
  "properties": {
    "items": {
      "items": {
        "$ref": "#/components/schemas/LedgerEntryView"
      },
      "title": "Items",
      "type": "array"
    }
  },
  "required": [
    "items"
  ],
  "title": "WalletTransactionsResponse",
  "type": "object"
}
```

### WardrobePick

```json
{
  "properties": {
    "id": {
      "title": "Id",
      "type": "string"
    },
    "image_url": {
      "title": "Image Url",
      "type": "string"
    },
    "reason": {
      "title": "Reason",
      "type": "string"
    },
    "title": {
      "title": "Title",
      "type": "string"
    }
  },
  "required": [
    "id",
    "title",
    "image_url",
    "reason"
  ],
  "title": "WardrobePick",
  "type": "object"
}
```
