import React from "react";

export const CardContainer = ({ title, icon, children }) => (
    <div className="card">
        <h3>
            {icon && (
                <img
                    className="ui image icon"
                    src={icon}
                    alt=""
                />
            )}
            {title}
        </h3>

        <div className="card-props">
            {children}
        </div>
    </div>
);
