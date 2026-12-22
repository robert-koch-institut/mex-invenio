import React, { useEffect, useMemo, useRef } from 'react';
import { Modal, Button } from 'semantic-ui-react';

import { useRecord, useForwardLinkedRecords } from '../api';
import { useSmartTranslation } from '../useSmartTranslation';
import { Record } from './Record';
import { useSupportModal } from "./useSupportModal";

// This id doesn't need to change on every render
const TITLE_ID = "support-record-title";

// Responsible for fetching and transforming data, then rendering the modal WITH supporting features like header
export const SupportRecordData = () => {
  const { current, previous, closeModal, goBack } = useSupportModal();
  const { mexId, title } = current;
  const previousTitle = previous?.title;

  const titleRef = useRef(null);
  const focusTitle = () => titleRef.current?.focus();
  useEffect(() => {
    focusTitle();
  }, [mexId]);

  const { data, isInitialLoading: loading, error } = useRecord(mexId);
  const { data: forwardData, isInitialLoading: forwardLoading, error: forwardError } = useForwardLinkedRecords(data?.id);
  const { smartT } = useSmartTranslation(data?.metadata?.resource_type?.id);

  const values = useMemo(() => ({
    ...data?.normalised,
    ...forwardData?.linked_records,
  }), [data, forwardData]);

  const renderContent = () => {
    // Should we translate these?
    if (loading || forwardLoading) return <p role="status">Loading… {mexId}</p>;
    if (error) return <p role="alert" style={{ color: "red" }}>Error: {error.message}</p>;

    return (
      <>
        {/* Don't prevent render if just the forwardLinks aren't available?  */}
        {forwardError && <p role="alert" className="muted">Linked records could not be loaded.</p>}
        <Record
          key={mexId}
          getLabel={smartT}
          language={window.APP_CONFIG?.current_lang}
          mexId={mexId}
          recordId={data.id}
          values={values}
        />
      </>
    );
  };

  return (
    <Modal
      aria-modal="true"
      aria-labelledby={TITLE_ID}
      className="right very wide custom-modal"
      closeOnDimmerClick={true}
      closeOnEscape={true}
      id={`${mexId}-record`}
      onClose={closeModal}
      onMount={focusTitle}
      open={true}
      role="dialog"
      size="large"
    >
      <div className="custom-modal-header">
        <Button
          aria-label="Close record"
          className="ui icon button button--close"
          icon
          onClick={closeModal}
        >
          <i className="close icon icon" />
        </Button>

        {previousTitle && (
          <Button
            type="button"
            className="link-like back ui button"
            onClick={goBack}
            aria-label={`Back to ${previousTitle}`}
          >
            <span aria-hidden="true">←</span> Back to: {previousTitle}
          </Button>
        )}
      </div>

      <Modal.Content className="content">
        <div className="scrolling"
          style={{ maxHeight: '85vh', overflowY: "scroll" }}
          role="region"
          tabIndex={-1}
          aria-label="Record content"
        >
          {/* Header component doesn't seem to forwardRef so style a native h3 instead */}
          <h3 className="ui header" id={TITLE_ID} tabIndex={-1} ref={titleRef}>
            {title}
          </h3>
          {renderContent()}
        </div>
      </Modal.Content>
    </Modal>
  );
};
