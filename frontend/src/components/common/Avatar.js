import React from "react";

function Avatar({ iniciales = "AD" }) {
  return <div className="avatar">{iniciales}</div>;
}

export default Avatar;
