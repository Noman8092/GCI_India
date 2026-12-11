/*
 * GCI public catalog: Supabase is the source of truth.
 *
 * data.js stays in place as an instant/offline fallback.  This script replaces
 * that fallback in-place after reading public, published courses from Supabase,
 * then listens for subsequent admin edits through Supabase Realtime.
 *
 * Load this file after /js/auth.js and before the page is made available to
 * visitors. It deliberately never uses a service-role key.
 */
(function() {
    'use strict';

    if (window.GCI_CATALOG_SYNC_ACTIVE) return;
    window.GCI_CATALOG_SYNC_ACTIVE = true;

    // app.js keeps a reference to this array as `C`, so mutate it rather than
    // assigning a new array. That makes every existing view update correctly.
    const catalog = Array.isArray(window.GCI_COURSES) ? window.GCI_COURSES : [];
    const PUBLIC_COLUMNS = [
        'id', 'slug', 'title', 'category', 'price', 'mrp', 'duration',
        'rating', 'rating_count', 'icon', 'tag', 'instructor', 'thumbnail_url',
        'seo_title', 'seo_desc', 'description', 'long_description', 'learn',
        'faq', 'sort_order', 'published'
    ].join(',');

    let inFlight = null;
    let refreshTimer = 0;
    let currentFingerprint = fingerprint(catalog);

    const number = (value, fallback) => {
        const parsed = Number(value);
        return Number.isFinite(parsed) ? parsed : fallback;
    };

    function formatCount(value) {
        const count = number(value, 0);
        return count > 0 ? count.toLocaleString('en-IN') : '';
    }

    // This is the one place where the database field names are translated into
    // the compact field names used by the current app.js templates.
    function toPublicCourse(row) {
        return {
            id: row.id,
            slug: row.slug,
            t: row.title || 'Untitled course',
            cat: row.category || 'computer',
            p: number(row.price, 0),
            m: number(row.mrp, 0),
            d: row.duration || '',
            r: number(row.rating, 0),
            n: formatCount(row.rating_count),
            i: row.icon || 'school',
            tag: row.tag || '',
            by: row.instructor || 'GCI India Faculty',
            thumb: row.thumbnail_url || '',
            seoTitle: row.seo_title || '',
            seoDesc: row.seo_desc || '',
            desc: row.description || '',
            long: row.long_description || '',
            learn: Array.isArray(row.learn) ? row.learn : [],
            faq: Array.isArray(row.faq) ? row.faq : []
        };
    }

    function fingerprint(items) {
        return items.map((item) => JSON.stringify(item)).join('\n');
    }

    function applyCatalog(rows) {
        const next = rows.map(toPublicCourse);
        const nextFingerprint = fingerprint(next);
        if (nextFingerprint === currentFingerprint) return false;

        catalog.splice(0, catalog.length, ...next);
        window.GCI_COURSES = catalog;
        currentFingerprint = nextFingerprint;

        // Preserve the visitor's current route and filter selection while redrawing.
        if (typeof route === 'function') route(1);
        window.dispatchEvent(new CustomEvent('gci:catalog-updated', {
            detail: { count: next.length }
        }));
        return true;
    }

    async function refreshCatalog() {
        if (inFlight) return inFlight;

        const request = (async() => {
            const result = await sb
                .from('courses')
                .select(PUBLIC_COLUMNS)
                .eq('published', true)
                .order('sort_order', { ascending: true })
                .order('id', { ascending: true });

            if (result.error) {
                // Keep the generated data.js snapshot on screen if the visitor is
                // offline or Supabase is temporarily unavailable.
                console.warn('[GCI catalog] live refresh failed; using fallback.', result.error.message);
                return false;
            }

            applyCatalog(result.data || []);
            return true;
        })();

        inFlight = request;
        try {
            return await request;
        } finally {
            if (inFlight === request) inFlight = null;
        }
    }

    function scheduleRefresh() {
        window.clearTimeout(refreshTimer);
        refreshTimer = window.setTimeout(() => {
            refreshCatalog();
        }, 150);
    }

    function startRealtime() {
        if (!sb || typeof sb.channel !== 'function') return;

        sb.channel('gci-public-courses-v1')
            .on('postgres_changes', {
                event: '*',
                schema: 'public',
                table: 'courses'
            }, scheduleRefresh)
            .subscribe((status) => {
                if (status === 'CHANNEL_ERROR' || status === 'TIMED_OUT') {
                    console.warn('[GCI catalog] realtime unavailable; next page load will refresh the catalog.');
                }
            });
    }

    // auth.js defines BACKEND and sb. If configuration is missing, the existing
    // static site continues to work instead of showing a blank catalog.
    if (typeof BACKEND === 'undefined' || !BACKEND || typeof sb === 'undefined' || !sb) {
        return;
    }

    window.GCI_CATALOG_SYNC = Object.freeze({ refresh: refreshCatalog });
    refreshCatalog();
    startRealtime();
}());