# Database Schema & Relationships

The PostgreSQL schema is defined in `prisma/schema.prisma`.

```mermaid
erDiagram
  Building ||--o{ Floor : has
  Floor ||--o{ Room : contains
  Room ||--o{ Tenancy : assigned
  Tenant ||--o{ Tenancy : holds
  Room ||--o{ Meter : equipped_with
  Meter ||--o{ MeterReading : records
  Tenancy ||--o{ Bill : billed
  Bill ||--o{ BillItem : itemized
  Bill ||--o{ PaymentAllocation : settled_by
  Payment ||--o{ PaymentAllocation : allocates
  Payment ||--o| Receipt : generates
  Tenancy ||--o{ SecurityDeposit : holds
  SecurityDeposit ||--o{ DepositTransaction : tracks
  Tenant ||--o{ Complaint : raises
  Tenant ||--o{ Conversation : opens
  Conversation ||--o{ Message : contains
```
