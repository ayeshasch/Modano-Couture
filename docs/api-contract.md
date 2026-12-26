# API contract

Generated from `backend/app` via `backend/scripts/export_openapi.py`.
Do not edit by hand; run the export script after changing routes or schemas.

Base prefix: `/api/v1` (except `/health`). Error envelope: `{ "error": { "code", "message" } }`.

## Endpoints

| Method | Path | Auth | Summary |
|---|---|---|---|
| DELETE | `/api/v1/account` | Bearer | Delete Current Account |
| GET | `/api/v1/garment-images` | Bearer | Read Garment Images |
| POST | `/api/v1/garment-images` | Bearer | Upload Garment Image |
| DELETE | `/api/v1/garment-images/{image_id}` | Bearer | Remove Garment Image |
| GET | `/api/v1/me` | Bearer | Read Me |
| GET | `/api/v1/media/garment-images/{image_id}` | Public | Read Garment Image Media |
| GET | `/api/v1/media/photos/{photo_id}` | Public | Read Photo Media |
| POST | `/api/v1/photos` | Bearer | Upload Photo |
| GET | `/api/v1/products` | Public | Browse Catalog |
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
| GET | `/api/v1/thrift` | Public | Browse Thrift |
| GET | `/api/v1/thrift/{listing_id}` | Public | Read Thrift Listing |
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

### Body_upload_garment_image_api_v1_garment_images_post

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
    "purpose": {
      "title": "Purpose",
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
    "visibility": {
      "title": "Visibility",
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
    "created_at",
    "purpose",
    "visibility"
  ],
  "title": "GarmentImageResponse",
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
    "price_minor": {
      "title": "Price Minor",
      "type": "integer"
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
