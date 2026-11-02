// TEMP file till we add actual DB connection.

// setup with invoices to check if theres been an update or an insert into the db
// add all fields from qb customer call to db
// payments JNGrease_QuickBooksPayments
// if all status's are true with invoices, payments and customers then add a record to the sync log table with the current date and time


require("dotenv").config();
const sql = require("mssql");
const queries = require("./queries.js");
const fs = require("fs");
const path = require("path");

const config = {
	user: process.env.DB_USER,
	password: process.env.DB_PASSWORD,
	server: process.env.DB_HOST,
	database: process.env.DB_NAME,
	port: parseInt(process.env.DB_PORT),
	options: {
		encrypt: process.env.DB_ENCRYPT === "true",
		trustServerCertificate: process.env.DB_TRUST_SERVER_CERT === "true",
	},
};

function isDbBypassed() {
	return !process.env.DB_HOST || process.env.DB_HOST === "your-sql-server-host";
}

function writeDump(type, data) {
	try {
		const dir = path.join(__dirname, "data_dump");
		if (!fs.existsSync(dir)) {
			fs.mkdirSync(dir);
		}
		const filepath = path.join(dir, `${type}.json`);
		let existing = [];
		if (fs.existsSync(filepath)) {
			try {
				existing = JSON.parse(fs.readFileSync(filepath, "utf8"));
			} catch (parseErr) {
				existing = [];
			}
		}
		existing.push(data);
		fs.writeFileSync(filepath, JSON.stringify(existing, null, 2), "utf8");
	} catch (e) {
		console.error("Error writing dump file:", e);
	}
}

async function connectDB() {
	if (isDbBypassed()) {
		console.log("⚠️ No database host configured. Bypassing database connection.");
		return;
	}
	try {
		await sql.connect(config);
		console.log("Connected to the database");
	} catch (err) {
		console.error("Database connection failed:", err);
	}
}

let dbService = {};

dbService.processCustomer = async function (customer) {
	if (isDbBypassed()) {
		console.log(`[Mock DB] Saving customer to data_dump/customers.json: ${customer.customerName || customer.customerId}`);
		writeDump("customers", customer);
		return true;
	}
	let status = false;
	try {
		const exists = await queries.checkCustomerExists(customer.customerId);

		if (exists) {
			await queries.updateCustomer(customer);
		} else {
			await queries.createCustomer(customer);
		}
		status = true;
	} catch (err) {
		console.error("Error in processCustomer:", err);
		throw err;
	}
	return status;
};

dbService.processInvoice = async function (invoice) {
	if (isDbBypassed()) {
		console.log(`[Mock DB] Saving invoice to data_dump/invoices.json: ID ${invoice.TransactionID}`);
		writeDump("invoices", invoice);
		return true;
	}
	try {
		const exists = await queries.checkInvoiceExists(invoice.TransactionID);

		if (exists) {
			await queries.updateInvoice(invoice);
		} else {
			await queries.createInvoice(invoice);
		}
		return true;
	} catch (err) {
		console.error("Error in processInvoice:", err);
		throw err;
	}
};

dbService.processPayment = async function (payment) {
	if (isDbBypassed()) {
		console.log(`[Mock DB] Saving payment to data_dump/payments.json: ID ${payment.TransactionId}`);
		writeDump("payments", payment);
		return true;
	}
	try {
		const exists = await queries.checkPaymentExists(payment.TransactionId);

		if (exists) {
			await queries.updatePayment(payment);
		} else {
			await queries.createPayment(payment);
		}
		return true;
	} catch (err) {
		console.error("Error in processPayment:", err);
		throw err;
	}
};

// function here to call add to the DB.
dbService.allDataAdded = async function dataAdded(logMessage) {
	if (isDbBypassed()) {
		console.log(`[Mock DB] Sync log: ${logMessage}`);
		return true;
	}
	try {
		const insertQuery = `INSERT INTO dbo.JNGrease_QuickBooksSyncLog
			(LastUpdateDate, LogMessage)
			VALUES 
			(GETDATE(), @logMessage)`;

		let request = new sql.Request();
		request.input("logMessage", sql.VarChar, logMessage || "Sync completed.");
		await request.query(insertQuery);
		console.log("Successfully added sync log entry");
		return true;
	} catch (err) {
		console.error("Error adding sync log:", err);
		return false;
	}
};

connectDB();

module.exports = {
	dbService,
};

// check to make sure that data already inserted or updated 
// 