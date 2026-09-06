import Controller from "sap/ui/core/mvc/Controller";
import Event from "sap/ui/base/Event";
import ColumnListItem from "sap/m/ColumnListItem";
import Table from "sap/m/Table";
import Filter from "sap/ui/model/Filter";
import FilterOperator from "sap/ui/model/FilterOperator";
import DatePicker from "sap/m/DatePicker";
import Input from "sap/m/Input";
import Select from "sap/m/Select";
import MessageToast from "sap/m/MessageToast";
import UIComponent from "sap/ui/core/UIComponent";
import ODataListBinding from "sap/ui/model/odata/v4/ODataListBinding";

export default class SalesOrders extends Controller {

    public onInit(): void {
        // Nothing to initialize.
    }

    public onGo(): void {
        const table = this.byId("salesOrdersTable") as Table;
        const binding =
            table.getBinding("items") as ODataListBinding | undefined;

        if (!binding) {
            return;
        }

        const filters: Filter[] = [];

        const orderIdInput =
            this.byId("orderIdFilter") as Input;

        const customerInput =
            this.byId("customerFilter") as Input;

        const statusSelect =
            this.byId("statusFilter") as Select;

        const dateFromPicker =
            this.byId("orderDateFromFilter") as DatePicker;

        const dateToPicker =
            this.byId("orderDateToFilter") as DatePicker;

        const orderId =
            orderIdInput.getValue().trim();

        const customerId =
            customerInput.getValue().trim();

        const status =
            statusSelect.getSelectedKey();

        const dateFrom =
            dateFromPicker.getDateValue();

        const dateTo =
            dateToPicker.getDateValue();

        if (orderId) {
            filters.push(
                new Filter(
                    "orderID",
                    FilterOperator.Contains,
                    orderId
                )
            );
        }

        if (customerId) {
            filters.push(
                new Filter(
                    "customer/customerID",
                    FilterOperator.Contains,
                    customerId
                )
            );
        }

        if (status) {
            filters.push(
                new Filter(
                    "status/code",
                    FilterOperator.EQ,
                    status
                )
            );
        }

        if (dateFrom) {
            const from = new Date(dateFrom);
            from.setHours(0, 0, 0, 0);

            filters.push(
                new Filter(
                    "orderDate",
                    FilterOperator.GE,
                    from
                )
            );
        }

        if (dateTo) {
            const to = new Date(dateTo);
            to.setHours(23, 59, 59, 999);

            filters.push(
                new Filter(
                    "orderDate",
                    FilterOperator.LE,
                    to
                )
            );
        }

        binding.filter(filters);

        MessageToast.show(
            filters.length > 0
                ? "Filters applied"
                : "All filters cleared"
        );
    }

    public onClear(): void {
        (
            this.byId("orderIdFilter") as Input
        ).setValue("");

        (
            this.byId("customerFilter") as Input
        ).setValue("");

        (
            this.byId("statusFilter") as Select
        ).setSelectedKey("");

        (
            this.byId("orderDateFromFilter") as DatePicker
        ).setDateValue(null);

        (
            this.byId("orderDateToFilter") as DatePicker
        ).setDateValue(null);

        const table =
            this.byId("salesOrdersTable") as Table;

        const binding =
            table.getBinding("items") as
            ODataListBinding | undefined;

        binding?.filter([]);

        MessageToast.show("Filters cleared");
    }
    public onCreate(): void {
        const table =
            this.byId("salesOrdersTable") as Table;

        const binding =
            table.getBinding("items") as
            ODataListBinding | undefined;

        if (!binding) {
            MessageToast.show(
                "Sales Orders binding is not available"
            );
            return;
        }

        const context = binding.create({});

        if (!context) {
            MessageToast.show(
                "Unable to create draft sales order"
            );
            return;
        }

        const creationPromise = context.created();

        if (!creationPromise) {
            MessageToast.show(
                "Unable to create draft sales order"
            );
            return;
        }

        creationPromise
            .then(() => {
                const path = context.getPath();

                if (!path || path.includes("$uid=")) {
                    MessageToast.show(
                        "Draft path is not available"
                    );
                    return;
                }

                const router =
                    UIComponent.getRouterFor(this);

                router.navTo(
                    "RouteSalesOrderDetails",
                    {
                        key: encodeURIComponent(path)
                    }
                );
            })
            .catch(() => {
                MessageToast.show(
                    "Unable to create draft sales order"
                );
            });
    }

    public onItemPress(event: Event): void {
        const item =
            event.getParameter(
                "listItem" as never
            ) as ColumnListItem;

        const context =
            item.getBindingContext();

        if (!context) {
            return;
        }

        const path =
            context.getPath();

        const router =
            UIComponent.getRouterFor(this);

        router.navTo(
            "RouteSalesOrderDetails",
            {
                key: encodeURIComponent(path)
            }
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
}
