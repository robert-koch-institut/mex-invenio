import React from "react";

export const CardPlaceholder = ({ lines = 3 }) => (
    <div className="card-props-p forced-vertical">
        <div className="card-prop-value">
            <div className="ui placeholder">
                <div className="paragraph">
                    {Array.from({ length: lines }, (_, index) => (
                        <div key={index} className="line" />
                    ))}
                </div>
            </div>
        </div>
    </div>
);
