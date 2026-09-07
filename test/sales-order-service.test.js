
const cds = require("@sap/cds");

const testServer = cds.test(__dirname + "/..");

testServer.defaults.auth = {
    username: "sales-user",
    password: "user123"
};

const { GET, POST } = testServer;

const customerId =
    "11111111-1111-1111-1111-111111111111";

const mechanicalPartId =
    "11111111-aaaa-aaaa-aaaa-111111111111";

function draftOrder() {
    return {
        IsActiveEntity: false,
        orderDate: "2026-09-07T00:00:00Z",
        customer_ID: customerId,
        status_code: "NEW",
        totalAmount: 0
    };
}

describe("Sales Order Service", () => {

    test("GET SalesOrders returns orders", async () => {
        const response =
            await GET("/sales-order/SalesOrders");

        expect(response.status).toBe(200);
        expect(Array.isArray(response.data.value))
            .toBe(true);
    });

    test("GET Customers returns customer master data", async () => {
        const response =
            await GET("/sales-order/Customers");

        expect(response.status).toBe(200);
        expect(response.data.value.length)
            .toBeGreaterThan(0);
        expect(response.data.value[0])
            .toHaveProperty("customerID");
    });

    test("GET MechanicalParts returns product master data", async () => {
        const response =
            await GET("/sales-order/MechanicalParts");

        expect(response.status).toBe(200);
        expect(response.data.value.length)
            .toBeGreaterThan(0);
        expect(response.data.value[0])
            .toHaveProperty("productID");
    });

    test("SalesOrders metadata contains draft fields", async () => {
        const response =
            await GET("/sales-order/$metadata");

        expect(response.status).toBe(200);
        expect(response.data)
            .toContain("IsActiveEntity");
    });

    test("CREATE Sales Order draft generates defaults", async () => {
        const response =
            await POST(
                "/sales-order/SalesOrders",
                draftOrder()
            );

        expect(response.status).toBe(201);
        expect(response.data.IsActiveEntity)
            .toBe(false);
        expect(response.data.orderID)
            .toMatch(/^SO-\d{4}-\d{6}$/);
        expect(response.data.orderDate)
            .toBeDefined();
        expect(response.data.status_code)
            .toBe("NEW");
        expect(Number(response.data.totalAmount))
            .toBe(0);
    });

    test("CREATE draft item calculates price and total", async () => {
        const orderResponse =
            await POST(
                "/sales-order/SalesOrders",
                draftOrder()
            );

        const orderId =
            orderResponse.data.ID;

        const itemResponse =
            await POST(
                `/sales-order/SalesOrders(ID=${orderId},IsActiveEntity=false)/items`,
                {
                    mechanicalPart_ID: mechanicalPartId,
                    quantity: 2
                }
            );

        expect(itemResponse.status).toBe(201);
        expect(Number(itemResponse.data.unitPrice))
            .toBe(85.5);
        expect(Number(itemResponse.data.totalPrice))
            .toBe(171);
    });

    test("CREATE draft item rejects insufficient stock", async () => {
        const orderResponse =
            await POST(
                "/sales-order/SalesOrders",
                draftOrder()
            );

        const orderId =
            orderResponse.data.ID;

        await expect(
            POST(
                `/sales-order/SalesOrders(ID=${orderId},IsActiveEntity=false)/items`,
                {
                    mechanicalPart_ID: mechanicalPartId,
                    quantity: 999999
                }
            )
        ).rejects.toThrow(/Insufficient stock/);
    });

    test("Draft can be activated", async () => {
        const orderResponse =
            await POST(
                "/sales-order/SalesOrders",
                draftOrder()
            );

        const orderId =
            orderResponse.data.ID;

        const response =
            await POST(
                `/sales-order/SalesOrders(ID=${orderId},IsActiveEntity=false)/draftActivate`,
                {}
            );

        expect(response.status).toBe(201);
        expect(response.data.IsActiveEntity)
            .toBe(true);
    });

    test("Confirm changes NEW order with item to CONFIRMED", async () => {
        const orderResponse =
            await POST(
                "/sales-order/SalesOrders",
                draftOrder()
            );

        const orderId =
            orderResponse.data.ID;

        await POST(
            `/sales-order/SalesOrders(ID=${orderId},IsActiveEntity=false)/items`,
            {
                mechanicalPart_ID: mechanicalPartId,
                quantity: 1
            }
        );

        await POST(
            `/sales-order/SalesOrders(ID=${orderId},IsActiveEntity=false)/draftActivate`,
            {}
        );

        const response =
            await POST(
                `/sales-order/SalesOrders(ID=${orderId},IsActiveEntity=true)/confirm`,
                {}
            );

        expect(response.status).toBe(204);
    });

    test("Confirm rejects NEW order without items", async () => {
        const orderResponse =
            await POST(
                "/sales-order/SalesOrders",
                draftOrder()
            );

        const orderId =
            orderResponse.data.ID;

        await POST(
            `/sales-order/SalesOrders(ID=${orderId},IsActiveEntity=false)/draftActivate`,
            {}
        );

        await expect(
            POST(
                `/sales-order/SalesOrders(ID=${orderId},IsActiveEntity=true)/confirm`,
                {}
            )
        ).rejects.toThrow(
            /without items/
        );
    });

    test("Cancel changes NEW order to CANCELLED", async () => {
        const orderResponse =
            await POST(
                "/sales-order/SalesOrders",
                draftOrder()
            );

        const orderId =
            orderResponse.data.ID;

        await POST(
            `/sales-order/SalesOrders(ID=${orderId},IsActiveEntity=false)/draftActivate`,
            {}
        );

        const response =
            await POST(
                `/sales-order/SalesOrders(ID=${orderId},IsActiveEntity=true)/cancel`,
                {}
            );

        expect(response.status).toBe(204);
    });
});
