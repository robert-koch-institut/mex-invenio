import React from "react";
import { Placeholder } from "semantic-ui-react";

import { CardProperty } from "./CardProperty";
import { CardValue } from "./CardValue";

export const CardPlaceholder = ({ lines = 3 }) => (
  <CardProperty>
    <CardValue>
      <Placeholder>
        <Placeholder.Paragraph>
          {Array.from({ length: lines }, (_, index) => (
            <Placeholder.Line key={index} />
          ))}
        </Placeholder.Paragraph>
      </Placeholder>
    </CardValue>
  </CardProperty>
);
