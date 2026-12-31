import { sandbox } from "./sandbox.mjs";
sandbox(process.env).listen(Number(process.env.PORT || 10000), "0.0.0.0");
