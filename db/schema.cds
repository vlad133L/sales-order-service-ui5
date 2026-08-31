namespace crm.sales;

using {
    cuid,
    managed
} from '@sap/cds/common';

@title      : 'Customer'
@description: 'Customer master data'
entity Customers : cuid, managed {

    @title        : 'Customer ID'
    @mandatory
    customerID : String(20);

    @title        : 'First Name'
    @mandatory
    @assert.format: '^[A-Za-zÀ-ÿÄÖÜäöüßА-Яа-яЁё\\- ]+$'
    firstName  : String(50);

    @title        : 'Last Name'
    @mandatory
    @assert.format: '^[A-Za-zÀ-ÿÄÖÜäöüßА-Яа-яЁё\\- ]+$'
    lastName   : String(50);

    @title        : 'Email'
    @assert.format: '^[^\\s@]+@[^\\s@]+\\.[^\\s@]+$'
    email      : String(100);

    @title: 'Phone'
    phone      : String(30);

    @title: 'Sales Orders'
    orders     : Composition of many SalesOrders
                     on orders.customer = $self;
}

@title      : 'Sales Order'
@description: 'Customer sales order'
entity SalesOrders : cuid, managed {

    @title: 'Order ID'
    @readonly
    orderID     : String(20);

    @title: 'Order Date'
    @mandatory
    orderDate   : DateTime;

    @title: 'Customer'
    @mandatory
    customer    : Association to Customers not null;

    @title: 'Status'
    @mandatory
    status      : Association to StatusCodes not null;

    @title: 'Total Amount'
    @readonly
    totalAmount : Decimal(15, 2);

    @title: 'Order Items'
    items       : Composition of many SalesOrderItems
                      on items.order = $self;
}

@title      : 'Sales Order Item'
@description: 'Item belonging to a sales order'
entity SalesOrderItems : cuid {

    @title       : 'Sales Order'
    @mandatory
    order          : Association to SalesOrders not null;

    @title       : 'Mechanical Part'
    @mandatory
    mechanicalPart : Association to MechanicalParts not null;

    @title       : 'Quantity'
    @mandatory
    @assert.range: [
        (0),
        _
    ]
    quantity       : Integer;

    @title       : 'Unit Price'
    @readonly
    @assert.range: [
        (0),
        _
    ]
    unitPrice      : Decimal(15, 2);

    @title       : 'Total Price'
    @readonly
    @assert.range: [
        (0),
        _
    ]
    totalPrice     : Decimal(15, 2);
}

@title      : 'Mechanical Part'
@description: 'Mechanical part catalog'
entity MechanicalParts : cuid, managed {

    @title       : 'Product ID'
    @mandatory
    productID       : String(20);

    @title       : 'Name'
    @mandatory
    name            : String(100);

    @title: 'Description'
    description     : String(500);

    @title       : 'Price'
    @mandatory
    @assert.range: [
        (0),
        _
    ]
    price           : Decimal(15, 2);

    @title       : 'Quantity in Stock'
    @readonly
    @assert.range: [
        0,
        _
    ]
    quantityInStock : Integer;

    @title: 'Stock Items'
    stockItems      : Association to many WarehouseStock
                          on stockItems.mechanicalPart = $self;
}

@title      : 'Status Code'
@description: 'Sales order status catalog'
entity StatusCodes {

        @title: 'Status Code'
    key code        : String(20);

        @title       : 'Description'
        @mandatory
        description : String(100);

        @title       : 'Criticality'
        @assert.range: [
            0,
            3
        ]
        criticality : Integer;

        @title       : 'Sort Order'
        @assert.range: [
            0,
            _
        ]
        sortOrder   : Integer;
}


@title      : 'Warehouse'
@description: 'Warehouse master data'
entity Warehouses : cuid, managed {

    @title: 'Warehouse ID'
    @mandatory
    warehouseID : String(20);

    @title: 'Warehouse Name'
    @mandatory
    name        : String(100);

    @title: 'Location'
    location    : String(200);

    @title: 'Stock'
    stock       : Composition of many WarehouseStock
                      on stock.warehouse = $self;
}


@title      : 'Warehouse Stock'
@description: 'Mechanical part stock per warehouse'
entity WarehouseStock : cuid {

    @title       : 'Warehouse'
    @mandatory
    warehouse      : Association to Warehouses not null;

    @title       : 'Mechanical Part'
    @mandatory
    mechanicalPart : Association to MechanicalParts not null;

    @title       : 'Quantity'
    @assert.range: [
        0,
        _
    ]
    quantity       : Integer;

    @title       : 'Reserved'
    @assert.range: [
        0,
        _
    ]
    reserved       : Integer;
}
