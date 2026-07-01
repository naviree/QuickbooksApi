// Node 25 compatibility patch for buffer-equal-constant-time
const buffer = require("buffer");
if (!buffer.SlowBuffer) {
	buffer.SlowBuffer = class SlowBuffer {};
	buffer.SlowBuffer.prototype = { equal: function() {} };
}

require("dotenv").config();
const QuickBooks = require("node-quickbooks");
const { fetchToken } = require("./server.js");
const { json } = require("body-parser");
const DB = require("./db.js");
const { Transaction } = require("mssql");

const INTERVAL = 10000;

let accessToken = null;
let qbo = null;

function refreshAuthToken() {
	return fetchToken()
		.then((data) => {
			const accessToken = data.access_token;
			qbo = new QuickBooks(
				process.env.QB_CLIENT_ID,
				process.env.QB_CLIENT_SECRET,
				accessToken,
				null,
				process.env.QB_REALM_ID,
				process.env.QB_ENVIRONMENT === "sandbox",
				false,
				null,
				"2.0"
			);
		})
		.catch((error) => {
			console.error("Error fetching token:", error);
		});
}

function queryCustomers() {
	let date = new Date();
	date.setDate(date.getDate() - 5);

	return new Promise((resolve, reject) => {
		qbo.findCustomers(
			{
				fetchAll: true,
			},
			async function (e, response) {
				if (e) {
					console.error("Error fetching customers:", e);
					reject(e);
					return;
				}

				try {
					let customersRes = response.QueryResponse.Customer;
					let status = true;

					for (const c of customersRes) {
						let customer = {
							customerId: c.Id,
							customerName: c.FullyQualifiedName || null,
							firstName: c.GivenName || null,
							lastName: c.FamilyName || null,
							customerActive: c.Active || null,
							balance: c.Balance || null,
							telephone: c.PrimaryPhone?.FreeFormNumber || null,
							email: c.PrimaryEmailAddr?.Address || null,
							webAddr: c.WebAddr?.URI || null,
							shippingID: c.ShipAddr?.Id || null,
							shippingAddress1: c.ShipAddr?.Line1 || null,
							shippingAddress2: c.ShipAddr?.Line2 || null,
							shippingCity: c.ShipAddr?.City || null,
							shippingState:
								c.ShipAddr?.CountrySubDivisionCode || null,
							shippingZip: c.ShipAddr?.PostalCode || null,
							billingID: c.BillAddr?.Id || null,
							billingAddress1: c.BillAddr?.Line1 || null,
							billingAddress2: c.BillAddr?.Line2 || null,
							billingCity: c.BillAddr?.City || null,
							billingState:
								c.BillAddr?.CountrySubDivisionCode || null,
							billingZip: c.BillAddr?.PostalCode || null,
						};
						try {
							const result = await DB.dbService.processCustomer(
								customer
							);
							// If any customer processing fails, set status to false
							if (!result) status = false;
						} catch (error) {
							console.error(
								"Error processing customer to DB:",
								error
							);
							status = false;
						}
					}
					resolve(status);
				} catch (error) {
					console.error("Error processing customers:", error);
					reject(error);
				}
			}
		);
	});
}

function queryPayments() {
	try {
		return new Promise((resolve, reject) => {
			qbo.findPayments(
				{
					fetchAll: true,
				},
				async function (e, response) {
					if (e) {
						console.error("Error fetching payments:", e);
						reject(e);
						return;
					}
					try {
						let paymentsRes = response.QueryResponse.Payment;
						let status = true;

						for (const p of paymentsRes) {
							let payment = {
								TransactionId: p.Id,
								QBTimeCreated: p.MetaData.CreateTime || null,
								QBTimeModified:
									p.MetaData.LastUpdatedTime || null,
								QBCustomerID: p.CustomerRef?.value || null,
								QBTransactionDate: p.TxnDate || null,
								PaymentTotal: p.TotalAmt || null,
								PaymentMethod:
									p.PaymentMethodRef?.value || null,
								DepositRef:
									p.DepositToAccountRef?.value || null,
								RelatedTransactionId:
									p.Line?.[0]?.LinkedTxn?.[0]?.TxnId || null,
								RelatedTransactionType:
									p.Line?.[0]?.LinkedTxn?.[0]?.TxnType ||
									null,
								PaymentMemo: p.PrivateNote || null,
							};
							await DB.dbService.processPayment(payment);
						}
						status = true;
						resolve(status);
					} catch (dbError) {
						console.error(
							"Error processing payments to DB:",
							dbError
						);
						status = false;
						reject(dbError);
					}
				}
			);
		});
	} catch (err) {
		console.error("Error in queryPayments:", err);
		status = false;
		return Promise.reject(err);
	}
}

function queryInvoices() {
	let date = new Date();
	date.setDate(date.getDate() - 5);

	try {
		return new Promise((resolve, reject) => {
			qbo.findInvoices(
				{
					fetchAll: true,
				},
				async function (err, response) {
					if (err) {
						console.error("Error fetching invoices:", err);
						reject(err);
						return;
					}
					try {
						let invoicesRes = response.QueryResponse.Invoice;
						let status = true;

						for (const i of invoicesRes) {
							let invoice = {
								TransactionID: i.Id,
								QBTimeCreated: i.MetaData.CreateTime || null,
								QBTimeModified:
									i.MetaData.LastUpdatedTime || null,
								QBCustomerID:
									i.CustomerRef?.value || null,
								QBTransactionDate: i.TxnDate || null,
								QBDueDate: i.DueDate || null,
								InvoiceTerms: i.SalesTermRef?.Name || null,
								InvoiceTotal: i.TotalAmt || null,
								InvoiceBalance: i.Balance || null,
								Description: i.CustomerMemo?.Value || null,
								WorkOrder:
									i.CustomField?.find(
										(field) => field.Name === "Work Order"
									)?.StringValue || null,
							};
							await DB.dbService.processInvoice(invoice);
						}
						status = true;
						resolve(status);
					} catch (dbError) {
						console.error(
							"Error processing invoices to DB:",
							dbError
						);
						status = false;
						reject(dbError);
					}
				}
			);
		});
	} catch (err) {
		console.error("Error in queryInvoices:", err);
		status = false;
		return Promise.reject(err);
	}
}

async function main() {

	try {
		await refreshAuthToken();
		console.log("Auth token refreshed");

		console.log("Querying customers...");
		const customerStatus = await queryCustomers();
		console.log("Customer query status:", customerStatus);

		console.log("Querying invoices...");
		const invoiceStatus = await queryInvoices();
		console.log("Invoice query status:", invoiceStatus);

		console.log("Querying payments...");
		const paymentStatus = await queryPayments();
		console.log("Payment query status:", paymentStatus);

		let logMessage = "Sync completed successfully.";
		if (customerStatus && invoiceStatus && paymentStatus) {
			console.log("Successfully processed all data to database");
		} else {
			let failed = [];
			if (!customerStatus) failed.push("Customers");
			if (!invoiceStatus) failed.push("Invoices");
			if (!paymentStatus) failed.push("Payments");
			logMessage = `Sync partially failed. Issues with: ${failed.join(", ")}`;
			console.log(logMessage);
		}

		const succesfullyAdded = await DB.dbService.allDataAdded(logMessage);
		if (succesfullyAdded) {
			console.log("Successfully added sync log to DB");
		} else {
			console.log("Failed to add sync log to DB");
		}

		console.log("Done");
	} catch (error) {
		console.error("Error in main:", error);
	}
}

// setInterval(main, INTERVAL);
main();
