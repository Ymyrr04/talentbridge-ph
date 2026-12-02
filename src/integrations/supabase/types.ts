export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type Database = {
  // Allows to automatically instantiate createClient with right options
  // instead of createClient<Database, { PostgrestVersion: 'XX' }>(URL, KEY)
  __InternalSupabase: {
    PostgrestVersion: "14.18"
  }
  public: {
    Tables: {
      ai_suggestion_runs: {
        Row: {
          created_at: string
          id: string
          owner_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          owner_id: string
        }
        Update: {
          created_at?: string
          id?: string
          owner_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "ai_suggestion_runs_owner_id_fkey"
            columns: ["owner_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      applicant_cvs: {
        Row: {
          cv_original_filename: string | null
          cv_path: string
          owner_id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          cv_original_filename?: string | null
          cv_path: string
          owner_id?: string
          updated_at?: string
        }
        Update: {
          cv_original_filename?: string | null
          cv_path?: string
          owner_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "applicant_cvs_owner_id_fkey"
            columns: ["owner_id"]
            isOneToOne: true
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      applicant_profiles: {
        Row: {
          availability: string | null
          availability_list: string[] | null
          created_at: string
          cv_original_filename: string | null
          cv_path: string | null
          education: string[] | null
          english_level: string | null
          experience_level: string | null
          field: string | null
          highlights: string[] | null
          hourly_rate: number
          hours_per_week: number | null
          id: string
          industries: string[] | null
          owner_id: string
          past_titles: string[] | null
          role_title: string
          skills: string[] | null
          start_availability: string | null
          status: string
          summary: string | null
          time_zones: string[] | null
          tools: string[] | null
          updated_at: string
          video_duration_seconds: number | null
          video_path: string | null
          voice_link: string | null
          voice_path: string | null
          years_experience: number | null
        }
        ComputedFields: never
        Insert: {
          availability?: string | null
          availability_list?: string[] | null
          created_at?: string
          cv_original_filename?: string | null
          cv_path?: string | null
          education?: string[] | null
          english_level?: string | null
          experience_level?: string | null
          field?: string | null
          highlights?: string[] | null
          hourly_rate: number
          hours_per_week?: number | null
          id?: string
          industries?: string[] | null
          owner_id?: string
          past_titles?: string[] | null
          role_title: string
          skills?: string[] | null
          start_availability?: string | null
          status?: string
          summary?: string | null
          time_zones?: string[] | null
          tools?: string[] | null
          updated_at?: string
          video_duration_seconds?: number | null
          video_path?: string | null
          voice_link?: string | null
          voice_path?: string | null
          years_experience?: number | null
        }
        Update: {
          availability?: string | null
          availability_list?: string[] | null
          created_at?: string
          cv_original_filename?: string | null
          cv_path?: string | null
          education?: string[] | null
          english_level?: string | null
          experience_level?: string | null
          field?: string | null
          highlights?: string[] | null
          hourly_rate?: number
          hours_per_week?: number | null
          id?: string
          industries?: string[] | null
          owner_id?: string
          past_titles?: string[] | null
          role_title?: string
          skills?: string[] | null
          start_availability?: string | null
          status?: string
          summary?: string | null
          time_zones?: string[] | null
          tools?: string[] | null
          updated_at?: string
          video_duration_seconds?: number | null
          video_path?: string | null
          voice_link?: string | null
          voice_path?: string | null
          years_experience?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "applicant_profiles_owner_id_fkey"
            columns: ["owner_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      applicant_speed_test_runs: {
        Row: {
          id: string
          owner_id: string
          tested_at: string
        }
        ComputedFields: never
        Insert: {
          id?: string
          owner_id: string
          tested_at?: string
        }
        Update: {
          id?: string
          owner_id?: string
          tested_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "applicant_speed_test_runs_owner_id_fkey"
            columns: ["owner_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      applicant_trust: {
        Row: {
          assessment_passed_at: string | null
          backup_internet: boolean
          backup_internet_note: string | null
          backup_power: boolean
          backup_power_note: string | null
          id_verified_at: string | null
          linkedin_url: string | null
          owner_id: string
          phone_verified_at: string | null
          portfolio_url: string | null
          selfie_verified_at: string | null
          speed_mbps: number | null
          speed_tested_at: string | null
          speed_upload_mbps: number | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          assessment_passed_at?: string | null
          backup_internet?: boolean
          backup_internet_note?: string | null
          backup_power?: boolean
          backup_power_note?: string | null
          id_verified_at?: string | null
          linkedin_url?: string | null
          owner_id?: string
          phone_verified_at?: string | null
          portfolio_url?: string | null
          selfie_verified_at?: string | null
          speed_mbps?: number | null
          speed_tested_at?: string | null
          speed_upload_mbps?: number | null
          updated_at?: string
        }
        Update: {
          assessment_passed_at?: string | null
          backup_internet?: boolean
          backup_internet_note?: string | null
          backup_power?: boolean
          backup_power_note?: string | null
          id_verified_at?: string | null
          linkedin_url?: string | null
          owner_id?: string
          phone_verified_at?: string | null
          portfolio_url?: string | null
          selfie_verified_at?: string | null
          speed_mbps?: number | null
          speed_tested_at?: string | null
          speed_upload_mbps?: number | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "applicant_trust_owner_id_fkey"
            columns: ["owner_id"]
            isOneToOne: true
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      compatibility_progress: {
        Row: {
          answers: NonNullable<Json>
          consent_at: string | null
          consent_version: string | null
          option_order: NonNullable<Json>
          owner_id: string
          position: number
          started_at: string
          timing: NonNullable<Json>
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          answers?: NonNullable<Json>
          consent_at?: string | null
          consent_version?: string | null
          option_order?: NonNullable<Json>
          owner_id?: string
          position?: number
          started_at?: string
          timing?: NonNullable<Json>
          updated_at?: string
        }
        Update: {
          answers?: NonNullable<Json>
          consent_at?: string | null
          consent_version?: string | null
          option_order?: NonNullable<Json>
          owner_id?: string
          position?: number
          started_at?: string
          timing?: NonNullable<Json>
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "compatibility_progress_owner_id_fkey"
            columns: ["owner_id"]
            isOneToOne: true
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      compatibility_results: {
        Row: {
          answers: NonNullable<Json>
          completed_at: string
          minutes_taken: number
          option_order: NonNullable<Json>
          owner_id: string
          recruiter_archetype: string | null
          result: NonNullable<Json>
          share_prompt_dismissed_at: string | null
          shared_with_clients_at: string | null
          version: string
        }
        ComputedFields: never
        Insert: {
          answers: NonNullable<Json>
          completed_at?: string
          minutes_taken: number
          option_order: NonNullable<Json>
          owner_id: string
          recruiter_archetype?: string | null
          result: NonNullable<Json>
          share_prompt_dismissed_at?: string | null
          shared_with_clients_at?: string | null
          version: string
        }
        Update: {
          answers?: NonNullable<Json>
          completed_at?: string
          minutes_taken?: number
          option_order?: NonNullable<Json>
          owner_id?: string
          recruiter_archetype?: string | null
          result?: NonNullable<Json>
          share_prompt_dismissed_at?: string | null
          shared_with_clients_at?: string | null
          version?: string
        }
        Relationships: [
          {
            foreignKeyName: "compatibility_results_owner_id_fkey"
            columns: ["owner_id"]
            isOneToOne: true
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      conversations: {
        Row: {
          applicant_id: string
          application_id: string
          client_id: string
          created_at: string
          id: string
          last_message_at: string
        }
        ComputedFields: never
        Insert: {
          applicant_id: string
          application_id: string
          client_id: string
          created_at?: string
          id?: string
          last_message_at?: string
        }
        Update: {
          applicant_id?: string
          application_id?: string
          client_id?: string
          created_at?: string
          id?: string
          last_message_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "conversations_applicant_id_fkey"
            columns: ["applicant_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "conversations_application_id_fkey"
            columns: ["application_id"]
            isOneToOne: true
            referencedRelation: "job_applications"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "conversations_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      id_verifications: {
        Row: {
          consent_at: string
          created_at: string
          id: string
          id_path: string
          owner_id: string
          reviewed_at: string | null
          reviewed_by: string | null
          selfie_path: string
          status: string
          submitted_at: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          consent_at?: string
          created_at?: string
          id?: string
          id_path: string
          owner_id: string
          reviewed_at?: string | null
          reviewed_by?: string | null
          selfie_path: string
          status?: string
          submitted_at?: string | null
          updated_at?: string
        }
        Update: {
          consent_at?: string
          created_at?: string
          id?: string
          id_path?: string
          owner_id?: string
          reviewed_at?: string | null
          reviewed_by?: string | null
          selfie_path?: string
          status?: string
          submitted_at?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "id_verifications_owner_id_fkey"
            columns: ["owner_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "id_verifications_reviewed_by_fkey"
            columns: ["reviewed_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      job_applications: {
        Row: {
          applicant_id: string
          applicant_profile_id: string
          cover_note: string
          created_at: string
          id: string
          job_id: string
          portfolio_url: string | null
          status: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          applicant_id: string
          applicant_profile_id: string
          cover_note?: string
          created_at?: string
          id?: string
          job_id: string
          portfolio_url?: string | null
          status?: string
          updated_at?: string
        }
        Update: {
          applicant_id?: string
          applicant_profile_id?: string
          cover_note?: string
          created_at?: string
          id?: string
          job_id?: string
          portfolio_url?: string | null
          status?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "job_applications_applicant_id_fkey"
            columns: ["applicant_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "job_applications_applicant_profile_id_fkey"
            columns: ["applicant_profile_id"]
            isOneToOne: false
            referencedRelation: "applicant_profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "job_applications_job_id_fkey"
            columns: ["job_id"]
            isOneToOne: false
            referencedRelation: "job_posts"
            referencedColumns: ["id"]
          },
        ]
      }
      job_posts: {
        Row: {
          created_at: string
          description: string
          employment_type: string | null
          experience_level: string | null
          hourly_rate: number | null
          hours_max: number | null
          hours_min: number | null
          hours_per_week: number | null
          id: string
          moderation_status: string
          must_have_tools: string[] | null
          owner_id: string
          portfolio_required: boolean
          project_duration: string | null
          rate_max: number | null
          rate_min: number | null
          status: string
          time_zones: string[] | null
          title: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          description: string
          employment_type?: string | null
          experience_level?: string | null
          hourly_rate?: number | null
          hours_max?: number | null
          hours_min?: number | null
          hours_per_week?: number | null
          id?: string
          moderation_status?: string
          must_have_tools?: string[] | null
          owner_id?: string
          portfolio_required?: boolean
          project_duration?: string | null
          rate_max?: number | null
          rate_min?: number | null
          status?: string
          time_zones?: string[] | null
          title: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          description?: string
          employment_type?: string | null
          experience_level?: string | null
          hourly_rate?: number | null
          hours_max?: number | null
          hours_min?: number | null
          hours_per_week?: number | null
          id?: string
          moderation_status?: string
          must_have_tools?: string[] | null
          owner_id?: string
          portfolio_required?: boolean
          project_duration?: string | null
          rate_max?: number | null
          rate_min?: number | null
          status?: string
          time_zones?: string[] | null
          title?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "job_posts_owner_id_fkey"
            columns: ["owner_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      job_views: {
        Row: {
          first_viewed_at: string
          job_id: string
          viewer_id: string
        }
        ComputedFields: never
        Insert: {
          first_viewed_at?: string
          job_id: string
          viewer_id: string
        }
        Update: {
          first_viewed_at?: string
          job_id?: string
          viewer_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "job_views_job_id_fkey"
            columns: ["job_id"]
            isOneToOne: false
            referencedRelation: "job_posts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "job_views_viewer_id_fkey"
            columns: ["viewer_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      messages: {
        Row: {
          body: string
          conversation_id: string
          created_at: string
          id: string
          read_at: string | null
          sender_id: string
        }
        ComputedFields: never
        Insert: {
          body: string
          conversation_id: string
          created_at?: string
          id?: string
          read_at?: string | null
          sender_id?: string
        }
        Update: {
          body?: string
          conversation_id?: string
          created_at?: string
          id?: string
          read_at?: string | null
          sender_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "messages_conversation_id_fkey"
            columns: ["conversation_id"]
            isOneToOne: false
            referencedRelation: "conversations"
            referencedColumns: ["id"]
          },
        ]
      }
      profile_suggestions: {
        Row: {
          created_at: string
          cv_path: string
          owner_id: string
          payload: NonNullable<Json>
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          cv_path: string
          owner_id: string
          payload: NonNullable<Json>
        }
        Update: {
          created_at?: string
          cv_path?: string
          owner_id?: string
          payload?: NonNullable<Json>
        }
        Relationships: [
          {
            foreignKeyName: "profile_suggestions_owner_id_fkey"
            columns: ["owner_id"]
            isOneToOne: true
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      profiles: {
        Row: {
          created_at: string
          email: string
          id: string
          name: string
          phone: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          email: string
          id: string
          name?: string
          phone?: string | null
          updated_at?: string
        }
        Update: {
          created_at?: string
          email?: string
          id?: string
          name?: string
          phone?: string | null
          updated_at?: string
        }
        Relationships: []
      }
      tool_catalog: {
        Row: {
          created_at: string
          id: string
          is_seeded: boolean
          name: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          is_seeded?: boolean
          name: string
        }
        Update: {
          created_at?: string
          id?: string
          is_seeded?: boolean
          name?: string
        }
        Relationships: []
      }
      tool_catalog_usage: {
        Row: {
          client_id: string
          tool_id: string
        }
        ComputedFields: never
        Insert: {
          client_id: string
          tool_id: string
        }
        Update: {
          client_id?: string
          tool_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "tool_catalog_usage_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "tool_catalog_usage_tool_id_fkey"
            columns: ["tool_id"]
            isOneToOne: false
            referencedRelation: "tool_catalog"
            referencedColumns: ["id"]
          },
        ]
      }
      user_roles: {
        Row: {
          created_at: string
          id: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          role?: Database["public"]["Enums"]["app_role"]
          user_id?: string
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      admin_delete_job: { Args: { _id: string }; Returns: undefined }
      admin_list_users: {
        Args: Record<PropertyKey, never>
        Returns: {
          created_at: string
          email: string
          id: string
          name: string
          phone: string
          role: Database["public"]["Enums"]["app_role"]
        }[]
      }
      admin_moderate_job: {
        Args: { _id: string; _status: string }
        Returns: undefined
      }
      admin_review_id_verification: {
        Args: { _decision: string; _id: string }
        Returns: undefined
      }
      applicant_score: {
        Args: { _owner: string }
        Returns: {
          breakdown: Json
          level: string
          total: number
        }[]
      }
      applicant_score_items: {
        Args: { _owner: string }
        Returns: {
          done: boolean
          item: string
          points: number
        }[]
      }
      applicant_score_level: { Args: { _score: number }; Returns: string }
      applicant_score_summary: {
        Args: { _owner: string }
        Returns: {
          level: string
          score: number
        }[]
      }
      apply_to_job: {
        Args: {
          _job_id: string
          _note: string
          _portfolio_url?: string
          _profile_id: string
        }
        Returns: string
      }
      begin_id_verification: {
        Args: { _owner: string }
        Returns: {
          consent_at: string
          created_at: string
          id: string
          id_path: string
          owner_id: string
          reviewed_at: string | null
          reviewed_by: string | null
          selfie_path: string
          status: string
          submitted_at: string | null
          updated_at: string
        }
        SetofOptions: {
          from: "*"
          to: "id_verifications"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      browse_jobs: {
        Args: Record<PropertyKey, never>
        Returns: {
          created_at: string
          description: string
          employment_type: string
          hours_max: number
          hours_min: number
          id: string
          portfolio_required: boolean
          rate_max: number
          rate_min: number
          title: string
        }[]
      }
      browse_talent: {
        Args: Record<PropertyKey, never>
        Returns: {
          hourly_rate: number
          id: string
          initials: string
          level: string
          role_title: string
          score: number
          updated_at: string
        }[]
      }
      browse_talent_identity: {
        Args: Record<PropertyKey, never>
        Returns: {
          id_verified: boolean
          profile_id: string
        }[]
      }
      claim_suggestion_run: {
        Args: Record<PropertyKey, never>
        Returns: boolean
      }
      client_can_view_cv: { Args: { _path: string }; Returns: boolean }
      client_can_view_profile_media: {
        Args: { _profile_id: string }
        Returns: boolean
      }
      compatibility_summary: { Args: { _owner: string }; Returns: Json }
      complete_compatibility: {
        Args: {
          _minutes: number
          _owner: string
          _result: Json
          _snapshot: Json
          _version: string
        }
        Returns: undefined
      }
      get_open_job: {
        Args: { _id: string }
        Returns: {
          created_at: string
          description: string
          employment_type: string
          experience_level: string
          hours_max: number
          hours_min: number
          id: string
          must_have_tools: string[]
          portfolio_required: boolean
          project_duration: string
          rate_max: number
          rate_min: number
          time_zones: string[]
          title: string
        }[]
      }
      has_completed_compatibility: {
        Args: { _owner: string }
        Returns: boolean
      }
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
      identity_photo_read_allowed: { Args: { _path: string }; Returns: boolean }
      identity_upload_allowed: { Args: { _path: string }; Returns: boolean }
      incoming_application_identity: {
        Args: Record<PropertyKey, never>
        Returns: {
          application_id: string
          id_verified: boolean
        }[]
      }
      incoming_application_internet: {
        Args: Record<PropertyKey, never>
        Returns: {
          application_id: string
          speed_mbps: number
          speed_tested_at: string
        }[]
      }
      incoming_application_profiles: {
        Args: Record<PropertyKey, never>
        Returns: {
          application_id: string
          availability_list: string[]
          education: string[]
          field: string
          highlights: string[]
          hours_per_week: number
          industries: string[]
          past_titles: string[]
          start_availability: string
          time_zones: string[]
          tools: string[]
          years_experience: number
        }[]
      }
      incoming_application_videos: {
        Args: Record<PropertyKey, never>
        Returns: {
          application_id: string
          video_path: string
        }[]
      }
      incoming_application_voices: {
        Args: Record<PropertyKey, never>
        Returns: {
          application_id: string
          voice_link: string
          voice_path: string
        }[]
      }
      incoming_application_work_style: {
        Args: Record<PropertyKey, never>
        Returns: {
          applicant_id: string
          application_id: string
        }[]
      }
      incoming_applications: {
        Args: Record<PropertyKey, never>
        Returns: {
          applicant_name: string
          cover_note: string
          created_at: string
          cv_original_filename: string
          cv_path: string
          hourly_rate: number
          id: string
          job_id: string
          job_title: string
          level: string
          portfolio_url: string
          role_title: string
          score: number
          status: string
        }[]
      }
      is_participant: {
        Args: { _conv: string; _user: string }
        Returns: boolean
      }
      mark_read: { Args: { _conversation_id: string }; Returns: undefined }
      my_applications: {
        Args: Record<PropertyKey, never>
        Returns: {
          cover_note: string
          created_at: string
          id: string
          job_id: string
          job_status: string
          job_title: string
          role_title: string
          status: string
        }[]
      }
      my_compatibility_sharing: {
        Args: Record<PropertyKey, never>
        Returns: {
          completed: boolean
          prompt_dismissed_at: string
          shared_at: string
        }[]
      }
      my_conversations: {
        Args: Record<PropertyKey, never>
        Returns: {
          application_id: string
          id: string
          job_title: string
          last_body: string
          last_message_at: string
          last_sender_id: string
          other_name: string
          role_title: string
          unread: number
        }[]
      }
      my_job_stats: {
        Args: Record<PropertyKey, never>
        Returns: {
          applicants: number
          contacted: number
          created_at: string
          id: string
          pending: number
          rate_max: number
          rate_min: number
          rejected: number
          shortlisted: number
          status: string
          title: string
          views: number
        }[]
      }
      record_job_view: { Args: { _job_id: string }; Returns: undefined }
      save_applicant_speed_test: {
        Args: { _download: number; _owner: string; _upload: number }
        Returns: {
          speed_mbps: number
          speed_tested_at: string
          speed_upload_mbps: number
        }[]
      }
      save_profile_suggestions: {
        Args: { _cv_path: string; _payload: Json }
        Returns: undefined
      }
      set_application_status: {
        Args: { _id: string; _status: string }
        Returns: undefined
      }
      set_compatibility_sharing: { Args: { _share: boolean }; Returns: string }
      start_conversation: {
        Args: { _application_id: string; _body: string }
        Returns: string
      }
      submit_id_verification: {
        Args: { _id: string; _owner: string }
        Returns: undefined
      }
      suggest_tools: {
        Args: { _q: string }
        Returns: {
          name: string
        }[]
      }
      unread_message_count: {
        Args: Record<PropertyKey, never>
        Returns: number
      }
      valid_highlights: { Args: { _h: string[] }; Returns: boolean }
      valid_text_list: {
        Args: { _max_items: number; _max_len: number; _t: string[] }
        Returns: boolean
      }
      valid_tool_list: { Args: { _t: string[] }; Returns: boolean }
    }
    Enums: {
      app_role: "applicant" | "client" | "admin"
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
}

type DatabaseWithoutInternals = Omit<Database, "__InternalSupabase">

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">]

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] &
        DefaultSchema["Views"])
    ? (DefaultSchema["Tables"] &
        DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R
      }
      ? R
      : never
    : never

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I
      }
      ? I
      : never
    : never

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U
      }
      ? U
      : never
    : never

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    | keyof DefaultSchema["Enums"]
    | { schema: keyof DatabaseWithoutInternals },
  EnumName extends (DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never) = never,
> = DefaultSchemaEnumNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
    ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
    : never

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends (PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never) = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never

export const Constants = {
  public: {
    Enums: {
      app_role: ["applicant", "client", "admin"],
    },
  },
} as const
