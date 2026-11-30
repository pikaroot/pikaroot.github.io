import React from 'react';
import Mascot from '@site/src/components/Mascot';

// Docusaurus wraps the whole app in <Root>: the mascot lives here so it shows on every page.
export default function Root({children}) {
  return (
    <>
      {children}
      <Mascot />
    </>
  );
}
