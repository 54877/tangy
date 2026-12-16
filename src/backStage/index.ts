import { createElement } from "react";
import { Navigate } from "react-router-dom";
import backStageCourse from "./backStageCourse";
import userList from "./userList";
import tags from "./tags";
import category from "./category";

export default {
  path: "backStage",

  async lazy() {
    const { BackStage } = await import("./backStage");
    return { Component: BackStage };
  },

  children: [
    {
      index: true,
      element: createElement(Navigate, { to: "tags", replace: true }),
    },
    tags,
    backStageCourse,
    userList,
    category,
  ],
};
