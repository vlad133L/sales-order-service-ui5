using {crm.sales as db} from '../db/schema';

@path       : '/sales-order'
@title      : 'Sales Order Service'
@description: 'Sales Order management service'
service SalesOrderService {

    @odata.draft.enabled
    entity SalesOrders as projection on db.SalesOrders
        actions {
            @requires: 'User'
            action confirm();

            @requires: 'User'
            action cancel();
        };

    entity SalesOrderItems as projection on db.SalesOrderItems;
    entity Customers as projection on db.Customers;
    entity MechanicalParts as projection on db.MechanicalParts;
    entity StatusCodes as projection on db.StatusCodes;
    entity Warehouses as projection on db.Warehouses;
    entity WarehouseStock as projection on db.WarehouseStock;
}
