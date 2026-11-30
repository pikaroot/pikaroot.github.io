import React from 'react';
import Dino from '@site/src/components/Dino';

// Docusaurus wraps the whole app in <Root>: the dino lives here so it shows on every page.
export default function Root({children}) {
  return (
    <>
      {children}
      <Dino />
    </>
  );
}
