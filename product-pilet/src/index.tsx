import * as React from "react";
import type { PiletApi } from "shell";


const Page = React.lazy(() => import("./Page"));

export function setup(app: PiletApi) {
  app.registerPage("/page", Page);
}
