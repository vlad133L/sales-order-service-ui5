import Controller from "sap/ui/core/mvc/Controller";
import Event from "sap/ui/base/Event";
import History from "sap/ui/core/routing/History";
import UIComponent from "sap/ui/core/UIComponent";
import MessageToast from "sap/m/MessageToast";
import SelectDialog from "sap/m/SelectDialog";
import StandardListItem from "sap/m/StandardListItem";
import ListBinding from "sap/ui/model/ListBinding";
import Filter from "sap/ui/model/Filter";
import FilterOperator from "sap/ui/model/FilterOperator";
import Fragment from "sap/ui/core/Fragment";

export default class SalesOrderDetails extends Controller {

    private customerValueHelp?: SelectDialog;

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
        const dialog = event.getSource() as SelectDialog;

        const searchValue =
            event.getParameter("value" as never) as string;

        const binding =
            dialog.getBinding("items") as ListBinding | undefined;

        if (!binding) {
            return;
        }

        if (!searchValue) {
            binding.filter([]);
            return;
        }

        const filters: Filter[] = [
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
        ];

        binding.filter(
            new Filter({
                filters,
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

        const customerContext = item.getBindingContext();

        if (!customerContext) {
            return;
        }

        const customer = customerContext.getObject() as {
            ID: string;
            customerID: string;
        };

        const orderContext = this.getView()?.getBindingContext();

        if (!orderContext) {
            MessageToast.show(
                "Sales order context is not available"
            );
            return;
        }

        const contextWithSetProperty = orderContext as unknown as {
            setProperty: (
                path: string,
                value: unknown
            ) => Promise<void>;
            requestRefresh?: () => Promise<void>;
        };

        contextWithSetProperty
            .setProperty(
                "customer_ID",
                customer.ID
            )
            .then(async () => {
                if (contextWithSetProperty.requestRefresh) {
                    await contextWithSetProperty.requestRefresh();
                }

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
        // SelectDialog closes itself after Cancel.
    }

    public onNavBack(_event?: Event): void {
        const history = History.getInstance();

        if (history.getPreviousHash() !== undefined) {
            window.history.go(-1);
            return;
        }

        UIComponent
            .getRouterFor(this)
            .navTo(
                "RouteSalesOrders",
                {},
                true
            );
    }

    public onEdit(): void {
        MessageToast.show(
            "Edit functionality will be implemented next"
        );
    }

    public onConfirm(): void {
        MessageToast.show(
            "Confirm functionality will be implemented next"
        );
    }

    public onCancel(): void {
        MessageToast.show(
            "Cancel functionality will be implemented next"
        );
    }

    public onAddItem(): void {
        MessageToast.show(
            "Add Item dialog will be implemented next"
        );
    }

    public formatStatusState(
        status: string
    ): "None" | "Warning" | "Information" | "Success" | "Error" {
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
        this.customerValueHelp = undefined;
    }
}
