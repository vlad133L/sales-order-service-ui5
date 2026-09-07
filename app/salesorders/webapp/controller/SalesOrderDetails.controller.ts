import Controller from "sap/ui/core/mvc/Controller";
import Event from "sap/ui/base/Event";
import History from "sap/ui/core/routing/History";
import UIComponent from "sap/ui/core/UIComponent";
import MessageToast from "sap/m/MessageToast";
import Dialog from "sap/m/Dialog";
import Input from "sap/m/Input";
import SelectDialog from "sap/m/SelectDialog";
import StandardListItem from "sap/m/StandardListItem";
import ListBinding from "sap/ui/model/ListBinding";
import Filter from "sap/ui/model/Filter";
import FilterOperator from "sap/ui/model/FilterOperator";
import Fragment from "sap/ui/core/Fragment";
import Table from "sap/m/Table";
import ODataListBinding from "sap/ui/model/odata/v4/ODataListBinding";
import ODataContext from "sap/ui/model/odata/v4/Context";
import ODataModel from "sap/ui/model/odata/v4/ODataModel";
import ODataContextBinding from "sap/ui/model/odata/v4/ODataContextBinding";

export default class SalesOrderDetails extends Controller {

    private customerValueHelp?: SelectDialog;
    private mechanicalPartValueHelp?: SelectDialog;
    private addItemDialog?: Dialog;
    private selectedMechanicalPartId?: string;

    public onInit(): void {
        const router = UIComponent.getRouterFor(this);

        router
            .getRoute("RouteSalesOrderDetails")
            ?.attachPatternMatched(
                this.onRouteMatched,
                this
            );
    }

    private onRouteMatched(event: Event): void {
        const view = this.getView();

        if (!view) {
            return;
        }

        const args =
            event.getParameter("arguments" as never) as {
                key?: string;
            };

        if (!args.key) {
            return;
        }

        const path = decodeURIComponent(args.key);

        view.bindElement({
            path,
            parameters: {
                $expand: "customer,status,items($expand=mechanicalPart)"
            }
        });
    }

    private getOrderContext(): ODataContext | undefined {
        return this.getView()?.getBindingContext() as
            ODataContext | undefined;
    }

    private getODataModel(): ODataModel | undefined {
        const model = this.getView()?.getModel();

        if (!model) {
            return undefined;
        }

        return model as ODataModel;
    }

    private async refreshOrderView(): Promise<void> {
        const view = this.getView();
        const context = this.getOrderContext();

        if (!view || !context) {
            return;
        }

        await context.requestRefresh();

        const table =
            view.byId("salesOrderItemsTable") as Table;

        const itemsBinding =
            table.getBinding("items") as
            ODataListBinding | undefined;

        itemsBinding?.refresh();
    }

    private async executeOrderAction(
        actionName: string
    ): Promise<void> {
        const context = this.getOrderContext();
        const model = this.getODataModel();

        if (!context || !model) {
            MessageToast.show(
                "Sales order context is not available"
            );
            return;
        }

        try {
            const action =
                model.bindContext(
                    `SalesOrderService.${actionName}(...)`,
                    context
                ) as ODataContextBinding;

            await action.execute();
            await context.requestRefresh();

            MessageToast.show(
                `${actionName} completed successfully`
            );
        } catch {
            MessageToast.show(
                `Unable to execute ${actionName}`
            );
        }
    }

    public async onEdit(): Promise<void> {
        const context = this.getOrderContext();

        if (!context) {
            MessageToast.show(
                "Sales order context is not available"
            );
            return;
        }

        const isActive =
            context.getProperty("IsActiveEntity") as boolean;

        if (!isActive) {
            MessageToast.show(
                "Sales order is already in draft edit mode"
            );
            return;
        }

        const model = this.getODataModel();

        if (!model) {
            MessageToast.show(
                "OData model is not available"
            );
            return;
        }

        try {
            const action =
                model.bindContext(
                    "SalesOrderService.draftEdit(...)",
                    context
                ) as ODataContextBinding;

            const result =
                await action.execute();

            if (!result) {
                MessageToast.show(
                    "Unable to edit sales order"
                );
                return;
            }

            const draftContext =
                result as ODataContext;

            const path =
                draftContext.getPath();

            if (!path) {
                MessageToast.show(
                    "Draft path is not available"
                );
                return;
            }

            UIComponent
                .getRouterFor(this)
                .navTo(
                    "RouteSalesOrderDetails",
                    {
                        key: encodeURIComponent(path)
                    },
                    true
                );

            MessageToast.show(
                "Sales order is now in edit mode"
            );
        } catch {
            MessageToast.show(
                "Unable to edit sales order"
            );
        }
    }

    public async onConfirm(): Promise<void> {
        const context = this.getOrderContext();
        const model = this.getODataModel();
        const view = this.getView();

        if (!context || !model || !view) {
            MessageToast.show(
                "Sales order context is not available"
            );
            return;
        }

        const isActive =
            context.getProperty("IsActiveEntity") as boolean;

        try {
            let activeContext = context;

            if (!isActive) {
                const activateAction =
                    model.bindContext(
                        "SalesOrderService.draftActivate(...)",
                        context
                    ) as ODataContextBinding;

                const activated =
                    await activateAction.execute();

                if (!activated) {
                    MessageToast.show(
                        "Unable to activate draft"
                    );
                    return;
                }

                activeContext =
                    activated as ODataContext;
            }

            const confirmAction =
                model.bindContext(
                    "SalesOrderService.confirm(...)",
                    activeContext
                ) as ODataContextBinding;

            await confirmAction.execute();

            const activePath =
                activeContext.getPath();

            if (!activePath) {
                MessageToast.show(
                    "Active sales order path is not available"
                );
                return;
            }

            view.bindElement({
                path: activePath,
                parameters: {
                    $expand:
                        "customer,status,items($expand=mechanicalPart)"
                }
            });

            await this.refreshOrderView();

            UIComponent
                .getRouterFor(this)
                .navTo(
                    "RouteSalesOrderDetails",
                    {
                        key: encodeURIComponent(activePath)
                    },
                    true
                );

            MessageToast.show(
                "Sales order confirmed"
            );
        } catch (error) {
            console.error(
                "CONFIRM ERROR:",
                error
            );

            const message =
                error instanceof Error
                    ? error.message
                    : String(error);

            MessageToast.show(
                `Confirm failed: ${message}`
            );
        }
    }

    public async onCancel(): Promise<void> {
        const context = this.getOrderContext();

        if (!context) {
            MessageToast.show(
                "Sales order context is not available"
            );
            return;
        }

        const isActive =
            context.getProperty("IsActiveEntity") as boolean;

        try {
            if (!isActive) {
                await context.delete();

                MessageToast.show(
                    "Draft sales order cancelled"
                );

                UIComponent
                    .getRouterFor(this)
                    .navTo(
                        "RouteSalesOrders",
                        {},
                        true
                    );

                return;
            }

            const model = this.getODataModel();

            if (!model) {
                MessageToast.show(
                    "OData model is not available"
                );
                return;
            }

            const cancelAction =
                model.bindContext(
                    "SalesOrderService.cancel(...)",
                    context
                ) as ODataContextBinding;

            await cancelAction.execute();
            await context.requestRefresh();

            MessageToast.show(
                "Sales order cancelled"
            );
        } catch {
            MessageToast.show(
                "Unable to cancel sales order"
            );
        }
    }

    public async onCustomerValueHelp(): Promise<void> {
        if (this.customerValueHelp) {
            this.customerValueHelp.open("");
            return;
        }

        const view = this.getView();

        if (!view) {
            return;
        }

        this.customerValueHelp = await Fragment.load({
            id: view.getId(),
            name: "crm.salesorders.salesorders.view.fragments.CustomerValueHelp",
            controller: this
        }) as SelectDialog;

        const model = view.getModel();

        if (model) {
            this.customerValueHelp.setModel(model);
        }

        view.addDependent(this.customerValueHelp);
        this.customerValueHelp.open("");
    }

    public onCustomerSearch(event: Event): void {
        const dialog =
            event.getSource() as SelectDialog;

        const searchValue =
            event.getParameter(
                "value" as never
            ) as string;

        const binding =
            dialog.getBinding(
                "items"
            ) as ListBinding | undefined;

        if (!binding) {
            return;
        }

        if (!searchValue) {
            binding.filter([]);
            return;
        }

        binding.filter(
            new Filter({
                filters: [
                    new Filter(
                        "customerID",
                        FilterOperator.Contains,
                        searchValue
                    ),
                    new Filter(
                        "firstName",
                        FilterOperator.Contains,
                        searchValue
                    ),
                    new Filter(
                        "lastName",
                        FilterOperator.Contains,
                        searchValue
                    )
                ],
                and: false
            })
        );
    }

    public onCustomerSelected(event: Event): void {
        const item =
            event.getParameter(
                "selectedItem" as never
            ) as StandardListItem;

        if (!item) {
            return;
        }

        const customerContext =
            item.getBindingContext();

        if (!customerContext) {
            return;
        }

        const customer =
            customerContext.getObject() as {
                ID: string;
                customerID: string;
            };

        const orderContext =
            this.getOrderContext();

        if (!orderContext) {
            MessageToast.show(
                "Sales order context is not available"
            );
            return;
        }

        const contextWithSetProperty =
            orderContext as unknown as {
                setProperty: (
                    path: string,
                    value: unknown
                ) => Promise<void>;
            };

        contextWithSetProperty
            .setProperty(
                "customer_ID",
                customer.ID
            )
            .then(async () => {
                await orderContext.requestRefresh();

                MessageToast.show(
                    `Customer ${customer.customerID} selected`
                );
            })
            .catch(() => {
                MessageToast.show(
                    "Unable to update customer"
                );
            });
    }

    public onCustomerValueHelpCancel(): void {
        // SelectDialog closes itself.
    }

    public async onAddItem(): Promise<void> {
        const view = this.getView();

        if (!view) {
            MessageToast.show(
                "View is not available"
            );
            return;
        }

        const context = this.getOrderContext();
        const model = this.getODataModel();

        if (!context || !model) {
            MessageToast.show(
                "Sales order context is not available"
            );
            return;
        }

        try {
            const isActive =
                context.getProperty("IsActiveEntity") as boolean;

            let draftContext = context;

            if (isActive) {
                const editAction =
                    model.bindContext(
                        "SalesOrderService.draftEdit(...)",
                        context
                    ) as ODataContextBinding;

                console.log(
                    "ADD ITEM: calling draftEdit",
                    context.getPath()
                );

                const result =
                    await editAction.execute();

                console.log(
                    "ADD ITEM: draftEdit result",
                    result
                );

                if (!result) {
                    MessageToast.show(
                        "Unable to create draft for item editing"
                    );
                    return;
                }

                draftContext =
                    result as ODataContext;

                const draftPath =
                    draftContext.getPath();

                if (!draftPath) {
                    MessageToast.show(
                        "Draft path is not available"
                    );
                    return;
                }

                view.bindElement({
                    path: draftPath,
                    parameters: {
                        $expand:
                            "customer,status,items($expand=mechanicalPart)"
                    }
                });

                await draftContext.requestRefresh();

                console.log(
                    "ADD ITEM: draft ready",
                    draftPath
                );
            }

            if (!this.addItemDialog) {
                console.log(
                    "ADD ITEM: loading AddItem fragment"
                );

                this.addItemDialog =
                    await Fragment.load({
                        id: view.getId(),
                        name:
                            "crm.salesorders.salesorders.view.fragments.AddItem",
                        controller: this
                    }) as Dialog;

                view.addDependent(
                    this.addItemDialog
                );
            }

            this.selectedMechanicalPartId =
                undefined;

            const partInput =
                view.byId(
                    "mechanicalPartInput"
                ) as Input;

            const quantityInput =
                view.byId(
                    "quantityInput"
                ) as Input;

            partInput.setValue("");
            quantityInput.setValue("1");

            this.addItemDialog.open();

        } catch (error) {
            console.error(
                "ADD ITEM OPEN ERROR:",
                error
            );

            const message =
                error instanceof Error
                    ? error.message
                    : String(error);

            MessageToast.show(
                `Unable to open Add Item: ${message}`
            );
        }
    }

    public async onMechanicalPartValueHelp(): Promise<void> {
        const view = this.getView();

        if (!view) {
            return;
        }

        if (!this.mechanicalPartValueHelp) {
            this.mechanicalPartValueHelp =
                await Fragment.load({
                    id: view.getId(),
                    name: "crm.salesorders.salesorders.view.fragments.MechanicalPartValueHelp",
                    controller: this
                }) as SelectDialog;

            const model = view.getModel();

            if (model) {
                this.mechanicalPartValueHelp.setModel(
                    model
                );
            }

            view.addDependent(
                this.mechanicalPartValueHelp
            );
        }

        this.mechanicalPartValueHelp.open("");
    }

    public onMechanicalPartSearch(event: Event): void {
        const dialog =
            event.getSource() as SelectDialog;

        const searchValue =
            event.getParameter(
                "value" as never
            ) as string;

        const binding =
            dialog.getBinding(
                "items"
            ) as ListBinding | undefined;

        if (!binding) {
            return;
        }

        if (!searchValue) {
            binding.filter([]);
            return;
        }

        binding.filter(
            new Filter({
                filters: [
                    new Filter(
                        "productID",
                        FilterOperator.Contains,
                        searchValue
                    ),
                    new Filter(
                        "name",
                        FilterOperator.Contains,
                        searchValue
                    ),
                    new Filter(
                        "description",
                        FilterOperator.Contains,
                        searchValue
                    )
                ],
                and: false
            })
        );
    }

    public onMechanicalPartSelected(event: Event): void {
        const item =
            event.getParameter(
                "selectedItem" as never
            ) as StandardListItem;

        if (!item) {
            return;
        }

        const context =
            item.getBindingContext();

        if (!context) {
            return;
        }

        const part =
            context.getObject() as {
                ID: string;
                productID: string;
            };

        this.selectedMechanicalPartId =
            part.ID;

        const input =
            this.getView()?.byId(
                "mechanicalPartInput"
            ) as Input | undefined;

        input?.setValue(
            part.productID
        );

        MessageToast.show(
            `Mechanical part ${part.productID} selected`
        );
    }

    public onMechanicalPartValueHelpCancel(): void {
        // SelectDialog closes itself.
    }

    public onSaveItem(): void {
        const view = this.getView();

        if (!view) {
            return;
        }

        if (!this.selectedMechanicalPartId) {
            MessageToast.show(
                "Please select a mechanical part"
            );
            return;
        }

        const quantityInput =
            view.byId(
                "quantityInput"
            ) as Input;

        const quantity =
            Number(
                quantityInput.getValue()
            );

        if (
            !Number.isInteger(quantity) ||
            quantity <= 0
        ) {
            MessageToast.show(
                "Quantity must be a positive integer"
            );
            return;
        }

        const table =
            view.byId(
                "salesOrderItemsTable"
            ) as Table;

        const binding =
            table.getBinding(
                "items"
            ) as ODataListBinding | undefined;

        if (!binding) {
            MessageToast.show(
                "Order items binding is not available"
            );
            return;
        }

        const itemContext =
            binding.create({
                mechanicalPart_ID:
                    this.selectedMechanicalPartId,
                quantity
            });

        if (!itemContext) {
            MessageToast.show(
                "Unable to create sales order item"
            );
            return;
        }

        const creationPromise =
            itemContext.created();

        if (!creationPromise) {
            MessageToast.show(
                "Unable to create sales order item"
            );
            return;
        }

        creationPromise
            .then(() => {
                this.addItemDialog?.close();

                MessageToast.show(
                    "Sales order item added"
                );

                void this.refreshOrderView()
                    .catch((error) => {
                        console.warn(
                            "Order view refresh failed:",
                            error
                        );
                    });
            })
            .catch((error) => {
                console.error(
                    "ADD ITEM ERROR:",
                    error
                );

                MessageToast.show(
                    "Unable to add sales order item"
                );
            });
    }

    public onCancelAddItem(): void {
        this.addItemDialog?.close();
    }

    public onNavBack(_event?: Event): void {
        const view = this.getView();

        view?.unbindElement();

        UIComponent
            .getRouterFor(this)
            .navTo(
                "RouteSalesOrders",
                {},
                true
            );
    }

    public formatStatusState(
        status: string
    ): "None" |
        "Warning" |
        "Information" |
        "Success" |
        "Error" {

        switch (status) {
            case "NEW":
                return "Warning";
            case "CONFIRMED":
                return "Information";
            case "IN_PROGRESS":
                return "Warning";
            case "READY":
                return "Success";
            case "COMPLETED":
                return "Success";
            case "CANCELLED":
                return "Error";
            default:
                return "None";
        }
    }

    public onExit(): void {
        this.customerValueHelp?.destroy();
        this.mechanicalPartValueHelp?.destroy();
        this.addItemDialog?.destroy();

        this.customerValueHelp =
            undefined;

        this.mechanicalPartValueHelp =
            undefined;

        this.addItemDialog =
            undefined;
    }
}
