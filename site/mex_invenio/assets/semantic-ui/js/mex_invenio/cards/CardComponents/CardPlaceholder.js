import React from "react";
import { CardProperty } from "./CardProperty";

export const CardPlaceholder = ({ lines = 3 }) => (
  <CardProperty>
    <div className="card-prop-value">
      <div className="ui placeholder">
        <div className="paragraph">
          {Array.from({ length: lines }, (_, index) => (
            <div key={index} className="line" />
          ))}
        </div>
      </div>
    </div>
  </CardProperty>
);
