import UIComponent from "sap/ui/core/UIComponent";
import MessageBox from "sap/m/MessageBox";
import ODataModel from "sap/ui/model/odata/v4/ODataModel";

import { createDeviceModel } from "./model/models";

/**
 * @namespace crm.salesorders.salesorders
 */
export default class Component extends UIComponent {

    public static metadata = {
        manifest: "json",
        interfaces: ["sap.ui.core.IAsyncContentCreation"]
    };

    private authorizationMessageShown = false;

    public init(): void {
        super.init();

        this.setModel(createDeviceModel(), "device");

        const model = this.getModel() as ODataModel;

        const binding = model.bindList("/SalesOrders", undefined, undefined, undefined, {
            $select: "ID"
        });

        binding.requestContexts(0, 1).catch((error: unknown) => {
            if (this.authorizationMessageShown) {
                return;
            }

            const statusCode = this.getErrorStatusCode(error);

            if (statusCode === 401 || statusCode === 403) {
                this.authorizationMessageShown = true;

                MessageBox.error(
                    statusCode === 401
                        ? "Authorization is required to use this application."
                        : "You are not authorized to access this application.",
                    {
                        title: "Authorization"
                    }
                );
            }
        });

        this.getRouter().initialize();
    }

    private getErrorStatusCode(error: unknown): number | undefined {
        if (
            typeof error === "object" &&
            error !== null &&
            "status" in error
        ) {
            const status = (error as { status?: unknown }).status;

            if (typeof status === "number") {
                return status;
            }

            if (typeof status === "string") {
                const parsedStatus = Number(status);

                return Number.isNaN(parsedStatus)
                    ? undefined
                    : parsedStatus;
            }
        }

        return undefined;
    }
}
