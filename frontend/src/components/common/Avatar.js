import React from "react";

function Avatar({ iniciales = "?" }) {
  return <div className="avatar" aria-hidden="true">{iniciales}</div>;
}

export default Avatar;
