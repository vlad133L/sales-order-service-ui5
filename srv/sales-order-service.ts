import cds, {
    ApplicationService,
    Request
} from '@sap/cds'

type SalesOrder = {
    ID?: string
    orderID?: string
    orderDate?: string
    customer_ID?: string
    status_code?: string
    totalAmount?: number | string
}

type SalesOrderItem = {
    ID?: string
    order_ID?: string
    mechanicalPart_ID?: string
    quantity?: number
    unitPrice?: number | string
    totalPrice?: number | string
}

type MechanicalPart = {
    ID: string
    productID: string
    name: string
    price: number | string
    quantityInStock: number
}

export default class SalesOrderService extends ApplicationService {

    async init(): Promise<void> {

        const {
            SalesOrders,
            SalesOrderItems
        } = this.entities

        this.before(
            'NEW',
            SalesOrders.drafts!,
            async (req: Request) => {

                const data = req.data as SalesOrder

                if (!data.orderID) {
                    data.orderID =
                        await this.generateOrderId()
                }

                if (!data.orderDate) {
                    data.orderDate =
                        new Date().toISOString()
                }

                if (!data.status_code) {
                    data.status_code = 'NEW'
                }

                data.totalAmount = 0
            }
        )

        this.before(
            'CREATE',
            SalesOrders,
            async (req: Request) => {

                const data = req.data as SalesOrder

                if (!data.orderID) {
                    data.orderID =
                        await this.generateOrderId()
                }

                if (!data.orderDate) {
                    data.orderDate =
                        new Date().toISOString()
                }

                if (!data.status_code) {
                    data.status_code = 'NEW'
                }

                if (
                    data.totalAmount === undefined ||
                    data.totalAmount === null
                ) {
                    data.totalAmount = 0
                }
            }
        )

        const calculateItem = async (
            req: Request
        ): Promise<void> => {

            const data =
                req.data as SalesOrderItem

            if (!data.mechanicalPart_ID) {
                req.error(
                    400,
                    'Mechanical part is required'
                )
                return
            }

            if (
                data.quantity === undefined ||
                data.quantity === null ||
                data.quantity <= 0
            ) {
                req.error(
                    400,
                    'Quantity must be greater than zero'
                )
                return
            }

            const part =
                await this.loadMechanicalPart(
                    req,
                    data.mechanicalPart_ID
                )

            if (!part) {
                req.error(
                    404,
                    `Mechanical part ${data.mechanicalPart_ID} was not found`
                )
                return
            }

            if (
                data.quantity >
                part.quantityInStock
            ) {
                req.error(
                    400,
                    `Insufficient stock for ${part.name}. Available: ${part.quantityInStock}`
                )
                return
            }

            const unitPrice =
                Number(part.price)

            const totalPrice =
                unitPrice * data.quantity

            data.unitPrice = unitPrice
            data.totalPrice = totalPrice
        }

        this.before(
            'CREATE',
            SalesOrderItems,
            calculateItem
        )

        this.before(
            'NEW',
            SalesOrderItems.drafts!,
            calculateItem
        )

        this.before(
            'UPDATE',
            SalesOrderItems,
            async (req: Request) => {

                const data =
                    req.data as SalesOrderItem

                if (
                    data.quantity === undefined &&
                    !data.mechanicalPart_ID
                ) {
                    return
                }

                const itemId = data.ID

                if (!itemId) {
                    return
                }

                const tx = cds.tx(req)

                const currentItem =
                    await tx.run(
                        SELECT.one
                            .from(SalesOrderItems)
                            .where({
                                ID: itemId
                            })
                    ) as SalesOrderItem | null

                if (!currentItem) {
                    req.error(
                        404,
                        'Sales order item was not found'
                    )
                    return
                }

                const mechanicalPartId =
                    data.mechanicalPart_ID ??
                    currentItem.mechanicalPart_ID

                const quantity =
                    data.quantity ??
                    currentItem.quantity

                if (!mechanicalPartId) {
                    req.error(
                        400,
                        'Mechanical part is required'
                    )
                    return
                }

                if (
                    quantity === undefined ||
                    quantity === null ||
                    quantity <= 0
                ) {
                    req.error(
                        400,
                        'Quantity must be greater than zero'
                    )
                    return
                }

                const part =
                    await this.loadMechanicalPart(
                        req,
                        mechanicalPartId
                    )

                if (!part) {
                    req.error(
                        404,
                        `Mechanical part ${mechanicalPartId} was not found`
                    )
                    return
                }

                if (
                    quantity >
                    part.quantityInStock
                ) {
                    req.error(
                        400,
                        `Insufficient stock for ${part.name}. Available: ${part.quantityInStock}`
                    )
                    return
                }

                const unitPrice =
                    Number(part.price)

                const totalPrice =
                    unitPrice * quantity

                data.unitPrice = unitPrice
                data.totalPrice = totalPrice
            }
        )

        this.before(
            'UPDATE',
            SalesOrderItems.drafts!,
            async (req: Request) => {

                const data =
                    req.data as SalesOrderItem

                if (
                    data.quantity === undefined &&
                    !data.mechanicalPart_ID
                ) {
                    return
                }

                const itemId = data.ID

                if (!itemId) {
                    return
                }

                const tx = cds.tx(req)

                const currentItem =
                    await tx.run(
                        SELECT.one
                            .from(SalesOrderItems.drafts!)
                            .where({
                                ID: itemId
                            })
                    ) as SalesOrderItem | null

                if (!currentItem) {
                    req.error(
                        404,
                        'Draft sales order item was not found'
                    )
                    return
                }

                const mechanicalPartId =
                    data.mechanicalPart_ID ??
                    currentItem.mechanicalPart_ID

                const quantity =
                    data.quantity ??
                    currentItem.quantity

                if (!mechanicalPartId) {
                    req.error(
                        400,
                        'Mechanical part is required'
                    )
                    return
                }

                if (
                    quantity === undefined ||
                    quantity === null ||
                    quantity <= 0
                ) {
                    req.error(
                        400,
                        'Quantity must be greater than zero'
                    )
                    return
                }

                const part =
                    await this.loadMechanicalPart(
                        req,
                        mechanicalPartId
                    )

                if (!part) {
                    req.error(
                        404,
                        `Mechanical part ${mechanicalPartId} was not found`
                    )
                    return
                }

                if (
                    quantity >
                    part.quantityInStock
                ) {
                    req.error(
                        400,
                        `Insufficient stock for ${part.name}. Available: ${part.quantityInStock}`
                    )
                    return
                }

                const unitPrice =
                    Number(part.price)

                const totalPrice =
                    unitPrice * quantity

                data.unitPrice = unitPrice
                data.totalPrice = totalPrice
            }
        )

        this.after(
            ['CREATE', 'UPDATE', 'DELETE'],
            SalesOrderItems,
            async (_data, req: Request) => {

                const data =
                    _data as SalesOrderItem

                const orderId =
                    data?.order_ID ??
                    req.data?.order_ID

                if (!orderId) {
                    return
                }

                await this.recalculateActiveOrderTotal(
                    req,
                    orderId
                )
            }
        )

        this.after(
            ['NEW', 'UPDATE', 'DELETE'],
            SalesOrderItems.drafts!,
            async (_data, req: Request) => {

                const data =
                    _data as SalesOrderItem

                const orderId =
                    data?.order_ID ??
                    req.data?.order_ID ??
                    req.params?.[0]?.order_ID

                if (!orderId) {
                    return
                }

                await this.recalculateDraftOrderTotal(
                    req,
                    orderId,
                    data
                )
            }
        )

        this.on(
            'confirm',
            SalesOrders,
            async (req: Request) => {

                const orderId =
                    req.params?.[0]?.ID

                if (!orderId) {
                    req.error(
                        400,
                        'Sales order ID is required'
                    )
                    return
                }

                const tx = cds.tx(req)

                const order =
                    await tx.run(
                        SELECT.one
                            .from(SalesOrders)
                            .where({
                                ID: orderId
                            })
                    ) as SalesOrder | null

                if (!order) {
                    req.error(
                        404,
                        'Sales order was not found'
                    )
                    return
                }

                if (
                    order.status_code !== 'NEW'
                ) {
                    req.error(
                        400,
                        `Order cannot be confirmed from status ${order.status_code}`
                    )
                    return
                }

                const items =
                    await tx.run(
                        SELECT.from(
                            SalesOrderItems
                        ).where({
                            order_ID: orderId
                        })
                    ) as SalesOrderItem[]

                if (!items.length) {
                    req.error(
                        400,
                        'Order cannot be confirmed without items'
                    )
                    return
                }

                await tx.run(
                    UPDATE(SalesOrders)
                        .set({
                            status_code:
                                'CONFIRMED'
                        })
                        .where({
                            ID: orderId
                        })
                )

                return tx.run(
                    SELECT.one
                        .from(SalesOrders)
                        .where({
                            ID: orderId
                        })
                )
            }
        )

        this.on(
            'cancel',
            SalesOrders,
            async (req: Request) => {

                const orderId =
                    req.params?.[0]?.ID

                if (!orderId) {
                    req.error(
                        400,
                        'Sales order ID is required'
                    )
                    return
                }

                const tx = cds.tx(req)

                const order =
                    await tx.run(
                        SELECT.one
                            .from(SalesOrders)
                            .where({
                                ID: orderId
                            })
                    ) as SalesOrder | null

                if (!order) {
                    req.error(
                        404,
                        'Sales order was not found'
                    )
                    return
                }

                const cancellableStatuses = [
                    'NEW',
                    'CONFIRMED',
                    'IN_PROGRESS'
                ]

                if (
                    !order.status_code ||
                    !cancellableStatuses.includes(
                        order.status_code
                    )
                ) {
                    req.error(
                        400,
                        `Order cannot be cancelled from status ${order.status_code}`
                    )
                    return
                }

                await tx.run(
                    UPDATE(SalesOrders)
                        .set({
                            status_code:
                                'CANCELLED'
                        })
                        .where({
                            ID: orderId
                        })
                )

                return tx.run(
                    SELECT.one
                        .from(SalesOrders)
                        .where({
                            ID: orderId
                        })
                )
            }
        )

        await super.init()
    }

    private async generateOrderId(): Promise<string> {

        const year =
            new Date().getFullYear()

        const prefix =
            `SO-${year}-`

        const rows =
            await cds.db.run(
                SELECT
                    .from(
                        this.entities.SalesOrders
                    )
                    .columns('orderID')
                    .where({
                        orderID: {
                            like:
                                `${prefix}%`
                        }
                    })
            ) as Array<{
                orderID?: string
            }>

        let maxNumber = 0

        for (const row of rows) {

            if (!row.orderID) {
                continue
            }

            const numberPart =
                row.orderID.substring(
                    prefix.length
                )

            const number =
                Number.parseInt(
                    numberPart,
                    10
                )

            if (
                Number.isInteger(number) &&
                number > maxNumber
            ) {
                maxNumber = number
            }
        }

        const nextNumber =
            maxNumber + 1

        return (
            `${prefix}` +
            `${String(nextNumber).padStart(6, '0')}`
        )
    }

    private async loadMechanicalPart(
        req: Request,
        mechanicalPartId: string
    ): Promise<MechanicalPart | null> {

        const tx = cds.tx(req)

        return tx.run(
            SELECT.one
                .from(
                    this.entities.MechanicalParts
                )
                .where({
                    ID: mechanicalPartId
                })
        ) as Promise<
            MechanicalPart | null
        >
    }

    private async recalculateActiveOrderTotal(
        req: Request,
        orderId: string
    ): Promise<void> {

        const tx = cds.tx(req)

        const items =
            await tx.run(
                SELECT
                    .from(
                        this.entities.SalesOrderItems
                    )
                    .columns(
                        'ID',
                        'order_ID',
                        'totalPrice'
                    )
                    .where({
                        order_ID: orderId
                    })
            ) as SalesOrderItem[]

        const totalAmount =
            items.reduce(
                (sum, item) =>
                    sum +
                    Number(
                        item.totalPrice ?? 0
                    ),
                0
            )

        await tx.run(
            UPDATE(
                this.entities.SalesOrders
            )
                .set({
                    totalAmount
                })
                .where({
                    ID: orderId
                })
        )
    }

    private async recalculateDraftOrderTotal(
        req: Request,
        orderId: string,
        currentItem?: SalesOrderItem
    ): Promise<void> {

        const tx = cds.tx(req)

        const draftItems =
            await tx.run(
                SELECT
                    .from(
                        this.entities.SalesOrderItems.drafts!
                    )
                    .columns(
                        'ID',
                        'order_ID',
                        'totalPrice'
                    )
                    .where({
                        order_ID: orderId
                    })
            ) as SalesOrderItem[]

        let totalAmount =
            draftItems.reduce(
                (sum, item) =>
                    sum +
                    Number(
                        item.totalPrice ?? 0
                    ),
                0
            )

        if (
            currentItem &&
            currentItem.order_ID === orderId &&
            currentItem.totalPrice !== undefined &&
            currentItem.totalPrice !== null
        ) {

            const exists =
                draftItems.some(
                    item =>
                        item.ID ===
                        currentItem.ID
                )

            if (!exists) {
                totalAmount +=
                    Number(
                        currentItem.totalPrice
                    )
            }
        }

        await tx.run(
            UPDATE(
                this.entities.SalesOrders.drafts!
            )
                .set({
                    totalAmount
                })
                .where({
                    ID: orderId
                })
        )
    }
}