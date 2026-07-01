// Node 25 compatibility patch for buffer-equal-constant-time
const buffer = require("buffer");
if (!buffer.SlowBuffer) {
	buffer.SlowBuffer = class SlowBuffer {};
	buffer.SlowBuffer.prototype = { equal: function() {} };
}

const express = require("express");

const app = express();
const path = require("path");
const fs = require("fs");
const OAuthClient = require("intuit-oauth");
const bodyParser = require("body-parser");
const dotenv = require("dotenv");

app.use(bodyParser.urlencoded({ extended: true }));
app.use(express.static(path.join(__dirname, "/public")));
app.engine("html", require("ejs").renderFile);

app.set("view engine", "html");
app.use(bodyParser.json());

const urlencodedParser = bodyParser.urlencoded({ extended: false });

let oauth2_token_json = null;
let redirectUri = "";

let oauthClient = null;

dotenv.config();

function updateEnvFile(key, value) {
	try {
		const envPath = path.join(__dirname, ".env");
		if (!fs.existsSync(envPath)) return;
		let content = fs.readFileSync(envPath, "utf8");
		const regex = new RegExp(`^${key}=.*$`, "m");
		if (regex.test(content)) {
			content = content.replace(regex, `${key}=${value}`);
		} else {
			content += `\n${key}=${value}`;
		}
		fs.writeFileSync(envPath, content, "utf8");
		console.log(`📝 Updated ${key} in .env file.`);
	} catch (err) {
		console.error("Error updating .env file:", err);
	}
}

if (process.env.QB_CLIENT_ID && process.env.QB_CLIENT_SECRET && process.env.QB_REFRESH_TOKEN) {
	oauthClient = new OAuthClient({
		clientId: process.env.QB_CLIENT_ID,
		clientSecret: process.env.QB_CLIENT_SECRET,
		environment: process.env.QB_ENVIRONMENT || "sandbox",
		redirectUri: process.env.QB_REDIRECT_URI || "http://localhost:3000/callback",
	});

	oauthClient.setToken({
		token_type: "bearer",
		refresh_token: process.env.QB_REFRESH_TOKEN,
		access_token: "dummy",
		expires_in: 3600,
		x_refresh_token_expires_in: 15552000,
	});

	oauth2_token_json = JSON.stringify(oauthClient.token, null, 2);
	console.log("🔑 Initialized OAuth client with refresh token from .env");
}

const PORT = 3000;
// Starts the serve but only once.
if (require.main === module) {
	const server = app.listen(PORT, () => {
		console.log(`💻 Server listening on port ${server.address().port}`);
	});
}

app.get("/", (req, res) => {
	res.render("index");
});

app.get("/authUri", urlencodedParser, function (req, res) {
	const cId = req.query.json.clientId || process.env.QB_CLIENT_ID;
	const cSecret = req.query.json.clientSecret || process.env.QB_CLIENT_SECRET;
	const env = req.query.json.environment || process.env.QB_ENVIRONMENT || "sandbox";
	const rUri = req.query.json.redirectUri || process.env.QB_REDIRECT_URI || "http://localhost:3000/callback";

	oauthClient = new OAuthClient({
		clientId: cId,
		clientSecret: cSecret,
		environment: env,
		redirectUri: rUri,
	});

	const authUri = oauthClient.authorizeUri({
		scope: [
			OAuthClient.scopes.Accounting,
			OAuthClient.scopes.OpenId,
			OAuthClient.scopes.Profile,
			OAuthClient.scopes.Email,
		],
		state: "intuit-test",
	});
	res.send(authUri);
});

// callback service parsing the authorization token and asking for the access token
app.get("/callback", function (req, res) {
	oauthClient
		.createToken(req.url)
		.then(function (authResponse) {
			oauth2_token_json = JSON.stringify(authResponse.json, null, 2);
			if (authResponse.json && authResponse.json.refresh_token) {
				updateEnvFile("QB_REFRESH_TOKEN", authResponse.json.refresh_token);
			}
		})
		.catch(function (e) {
			console.error(e);
		});

	res.send("");
});

app.get("/retrieveToken", function (req, res) {
	res.send(oauth2_token_json);
});

app.get("/refreshAccessToken", function (req, res) {
	if (!oauthClient) {
		return res.status(400).send("OAuth client is not initialized. Please authorize first.");
	}
	oauthClient
		.refresh()
		.then(function (authResponse) {
			console.log(
				`\n The Refresh Token is  ${JSON.stringify(authResponse.json)}`
			);
			oauth2_token_json = JSON.stringify(authResponse.json, null, 2);
			if (authResponse.json && authResponse.json.refresh_token) {
				updateEnvFile("QB_REFRESH_TOKEN", authResponse.json.refresh_token);
			}
			res.send(oauth2_token_json);
		})
		.catch(function (e) {
			console.error(e);
			res.status(500).send(e.message || "Failed to refresh token");
		});
});

// function to get the acces token when called from index.js
async function fetchToken() {
	try {
		const response = await fetch(
			"http://localhost:3000/refreshAccessToken"
		);
		if (!response.ok) {
			throw new Error(`HTTP error! Status: ${response.status}`);
		}
		const data = await response.json();
		return data;
	} catch (error) {
		console.error("Fetch error:", error);
		throw error;
	}
}

module.exports = {
	fetchToken,
};
