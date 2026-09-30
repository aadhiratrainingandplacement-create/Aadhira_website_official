import React, { useState, useEffect, useCallback } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { ApplicationFilters } from '../../components/admin/ApplicationFilters';
import { ApplicationTable } from '../../components/admin/ApplicationTable';
import { ApplicationDetailsModal } from '../../components/admin/ApplicationDetailsModal';
import { OpportunitySelectionModal } from '../../components/admin/OpportunitySelectionModal';
import {
  adminApi,
  type ApplicationListItem,
  type ApplicationListResponse,
} from '../../services/adminApi';

export const AdminApplications: React.FC = () => {
  const { id: urlAppId } = useParams<{ id?: string }>();
  const navigate = useNavigate();

  const [applications, setApplications] = useState<ApplicationListItem[]>([]);
  const [total, setTotal] = useState<number>(0);
  const [totalPages, setTotalPages] = useState<number>(1);
  const [page, setPage] = useState<number>(1);
  const [pageSize] = useState<number>(15);

  const [search, setSearch] = useState<string>('');
  const [status, setStatus] = useState<string>('all');
  const [profileType, setProfileType] = useState<string>('all');

  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [selectedAppId, setSelectedAppId] = useState<number | null>(
    urlAppId ? parseInt(urlAppId, 10) : null
  );
  const [opportunityCandidate, setOpportunityCandidate] = useState<ApplicationListItem | null>(null);

  const fetchApplications = useCallback(async () => {
    setIsLoading(true);
    try {
      const data: ApplicationListResponse = await adminApi.getApplications({
        page,
        pageSize,
        status,
        profileType,
        search,
      });
      setApplications(data.items);
      setTotal(data.total);
      setTotalPages(data.total_pages);
    } catch {
      setApplications([]);
      setTotal(0);
      setTotalPages(1);
    } finally {
      setIsLoading(false);
    }
  }, [page, pageSize, status, profileType, search]);

  useEffect(() => {
    fetchApplications();
  }, [fetchApplications]);

  // Synchronize modal state if URL param changes
  useEffect(() => {
    if (urlAppId) {
      setSelectedAppId(parseInt(urlAppId, 10));
    }
  }, [urlAppId]);

  const handleResetFilters = () => {
    setSearch('');
    setStatus('all');
    setProfileType('all');
    setPage(1);
  };

  const handleSelectApplication = (app: ApplicationListItem) => {
    setSelectedAppId(app.id);
  };

  const handleCloseModal = () => {
    setSelectedAppId(null);
    if (urlAppId) {
      navigate('/admin/applications', { replace: true });
    }
  };

  const handleApplicationUpdated = () => {
    fetchApplications();
  };

  return (
    <div className="space-y-6">
      {/* Header description */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl sm:text-3xl font-display font-extrabold text-on-surface tracking-tight">
            Candidate Pipeline
          </h2>
          <p className="text-sm text-muted-text mt-1">
            Review applicant qualifications, verify resumes, and advance candidates through placement and training stages.
          </p>
        </div>
      </div>

      {/* Filter and search bar */}
      <ApplicationFilters
        search={search}
        onSearchChange={(val) => {
          setSearch(val);
          setPage(1);
        }}
        status={status}
        onStatusChange={(val) => {
          setStatus(val);
          setPage(1);
        }}
        profileType={profileType}
        onProfileTypeChange={(val) => {
          setProfileType(val);
          setPage(1);
        }}
        onReset={handleResetFilters}
        totalCount={total}
      />

      {/* Table view */}
      <ApplicationTable
        applications={applications}
        isLoading={isLoading}
        page={page}
        pageSize={pageSize}
        total={total}
        totalPages={totalPages}
        onPageChange={(newPage) => setPage(newPage)}
        onSelectApplication={handleSelectApplication}
        onSelectForOpportunity={(app) => setOpportunityCandidate(app)}
      />

      {/* Detail Inspection Modal */}
      {selectedAppId && (
        <ApplicationDetailsModal
          applicationId={selectedAppId}
          onClose={handleCloseModal}
          onApplicationUpdated={handleApplicationUpdated}
        />
      )}

      {/* Standalone Opportunity Selection Modal from table action */}
      {opportunityCandidate && (
        <OpportunitySelectionModal
          candidate={opportunityCandidate}
          onClose={() => setOpportunityCandidate(null)}
          onInvitationSent={() => {
            fetchApplications();
          }}
        />
      )}
    </div>
  );
};
