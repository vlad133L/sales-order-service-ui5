using {SalesOrderService} from './sales-order-service';

annotate SalesOrderService.SalesOrders with @restrict: [
    {
        grant: 'READ',
        to: [
            'User',
            'Manager',
            'Admin'
        ]
    },
    {
        grant: [
            'CREATE',
            'UPDATE'
        ],
        to: [
            'User',
            'Manager',
            'Admin'
        ]
    },
    {
        grant: 'DELETE',
        to: [
            'Manager',
            'Admin'
        ]
    }
];

annotate SalesOrderService.SalesOrderItems with @restrict: [
    {
        grant: 'READ',
        to: [
            'User',
            'Manager',
            'Admin'
        ]
    },
    {
        grant: [
            'CREATE',
            'UPDATE'
        ],
        to: [
            'User',
            'Manager',
            'Admin'
        ]
    },
    {
        grant: 'DELETE',
        to: [
            'Manager',
            'Admin'
        ]
    }
];

annotate SalesOrderService.Customers with @restrict: [
    {
        grant: 'READ',
        to: [
            'User',
            'Manager',
            'Admin'
        ]
    },
    {
        grant: [
            'CREATE',
            'UPDATE',
            'DELETE'
        ],
        to: [
            'Manager',
            'Admin'
        ]
    }
];

annotate SalesOrderService.MechanicalParts with @restrict: [
    {
        grant: 'READ',
        to: [
            'User',
            'Manager',
            'Admin'
        ]
    },
    {
        grant: [
            'CREATE',
            'UPDATE',
            'DELETE'
        ],
        to: [
            'Manager',
            'Admin'
        ]
    }
];

annotate SalesOrderService.StatusCodes with @restrict: [
    {
        grant: 'READ',
        to: [
            'User',
            'Manager',
            'Admin'
        ]
    },
    {
        grant: [
            'CREATE',
            'UPDATE',
            'DELETE'
        ],
        to: [
            'Admin'
        ]
    }
];

annotate SalesOrderService.Warehouses with @restrict: [
    {
        grant: 'READ',
        to: [
            'User',
            'Manager',
            'Admin'
        ]
    },
    {
        grant: [
            'CREATE',
            'UPDATE',
            'DELETE'
        ],
        to: [
            'Manager',
            'Admin'
        ]
    }
];

annotate SalesOrderService.WarehouseStock with @restrict: [
    {
        grant: 'READ',
        to: [
            'User',
            'Manager',
            'Admin'
        ]
    },
    {
        grant: [
            'CREATE',
            'UPDATE',
            'DELETE'
        ],
        to: [
            'Manager',
            'Admin'
        ]
    }
];
