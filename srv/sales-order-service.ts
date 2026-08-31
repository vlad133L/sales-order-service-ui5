import { ApplicationService } from '@sap/cds'

export default class SalesOrderService extends ApplicationService {
    async init(): Promise<void> {
        const {
            SalesOrders,
            SalesOrderItems,
            MechanicalParts,
        } = this.entities

        this.before('CREATE', SalesOrders, async (req) => {
            console.log('Creating Sales Order', req.data)
        })

        this.before('CREATE', SalesOrderItems, async (req) => {
            console.log('Creating Sales Order Item', req.data)
        })

        await super.init()
    }
}