//
//  navigator-page.component.ts
//  web_for_mimi
//
//  Created by Iakov Senatov.
//  Copyright © 2026 Iakov Senatov. All rights reserved.
//
//  Description:
//  Route component for the MiMiNavigator landing page.
//

import {
        afterNextRender,
        ChangeDetectionStrategy,
        ChangeDetectorRef,
        Component,
        CUSTOM_ELEMENTS_SCHEMA,
        ElementRef,
        inject,
        OnDestroy,
        OnInit,
        ViewChild
} from '@angular/core';
import {CommonModule} from '@angular/common';
import {GitHubReleaseAsset} from '../../github.models';
import {GitHubService, RecentCommitViewModel} from '../../github.service';
import {Popover, PopoverModule} from 'primeng/popover';
import {CardModule} from 'primeng/card';
import {DividerModule} from 'primeng/divider';
import {TagModule} from 'primeng/tag';
import {RouterLink} from '@angular/router';
import {MacDownloadComponent} from '../../mac-download.component';
import {SiteHeaderComponent} from '../../site-header.component';
import {PageMetadataService} from '../../page-metadata.service';
import {navigatorMinimumMacOS} from '../../navigator-platform';
import {coreToolCards, productDetailCards} from './navigator-feature-cards';
import {GalleryImageItem, navigatorGalleryImages} from './navigator-gallery';
import {extractReleaseNoteSections, extractReleaseSummary, ReleaseNoteSection} from './navigator-release-notes';
import {register, SwiperContainer} from 'swiper/element/bundle';



type AnalyticsEventName =
    | 'download_click'
    | 'github_click'
    | 'homebrew_copy'
    | 'linkedin_click'
    | 'releases_click'
    | 'screenshot_open';



interface PageTip {
        title: string;
        text?: string;
        image?: { src: string; alt: string };
}



@Component({
        selector: 'app-navigator-page',
        standalone: true,
        imports: [CommonModule, PopoverModule, CardModule, DividerModule, TagModule, RouterLink, SiteHeaderComponent, MacDownloadComponent],
        schemas: [CUSTOM_ELEMENTS_SCHEMA],
        templateUrl: './navigator-page.component.html',
        styleUrls: ['../../styles/app.css', '../../styles/trends/page.css', '../../styles/navigator/prime.css', '../../styles/navigator/gallery.css', '../../styles/portal.css', '../../styles/card-surfaces.css'],
        changeDetection: ChangeDetectionStrategy.OnPush
})
export class NavigatorPageComponent implements OnInit, OnDestroy {
        protected latestVersion = 'Loading...';
        protected latestReleaseDate = 'Loading...';
        protected latestReleaseAge = 'Checking release age...';
        protected latestDmgReleaseNote = '';
        protected latestDmgFileDate = 'Checking DMG file date...';
        protected latestDmgFileAge = '';
        protected latestDmgUrl = 'https://github.com/senatov/MiMiNavigator/releases';
        protected readonly releasesPageUrl = 'https://github.com/senatov/MiMiNavigator/releases';
        protected latestReleaseUrl = this.releasesPageUrl;
        protected minimumMacOSVersion = 'macOS 27';
        protected readonly linkedInProfileUrl = 'https://www.linkedin.com/in/iakov-senatov-07060765/';
        protected recentCommits: RecentCommitViewModel[] = [];
        protected recentCommitsLoading = true;
        protected readonly highlightGroups = [
                {id: 'hero-product-details-title', title: 'Product details', cards: productDetailCards, proof: true},
                {id: 'hero-core-tools-title', title: 'Core tools', cards: coreToolCards, proof: false}
        ];
        protected releaseNotesLoading = true;
        protected releaseSummary = '';
        protected releaseNoteSections: ReleaseNoteSection[] = [];
        protected heroCarouselIndex = 0;
        protected activeTip?: PageTip;
        protected tipTrigger?: HTMLButtonElement;
        protected homebrewCopied = false;
        protected homebrewCopyStatus = '';
        protected readonly heroGalleryImages: GalleryImageItem[] = navigatorGalleryImages;
        protected displayPixelRatio = 1;
        protected readonly homebrewInstallCommand = 'brew tap senatov/tap >/dev/null && "$(brew --repo senatov/tap)/scripts/install-miminavigator"';
        protected readonly downloadPitchText = 'Work in two persistent panels with exact active-panel mirroring, TC-style hotkeys, document content search, read-only Git status, List, Preview, and Tree views, remote servers, archive folders, media conversion, and cloud sharing. The native SwiftUI + AppKit app is free, open source, and distributed as a signed, notarized DMG.';
        private readonly cdr = inject(ChangeDetectorRef);
        private readonly gitHubService = inject(GitHubService);
        private readonly pageMetadata = inject(PageMetadataService);
        @ViewChild('gallery') private gallery?: ElementRef<SwiperContainer>;
        private homebrewCopyTimerId: number | null = null;
        private latestReleaseIsoDate: string | null = null;
        private latestDmgIsoDate: string | null = null;
        private releaseAgeTimerId: number | null = null;



        constructor() {
                afterNextRender(() => {
                        this.displayPixelRatio = Math.max(1, window.devicePixelRatio || 1);
                        this.initializeGallery();
                        void this.loadLatestRelease();
                        void this.loadRecentCommits();
                        this.cdr.markForCheck();
                });
        }



        protected get heroGalleryProgressLabel(): string {
                return `${this.heroCarouselIndex + 1} / ${this.heroGalleryImages.length}`;
        }



        ngOnInit(): void {
                this.pageMetadata.restoreNavigator();
        }



        ngOnDestroy(): void {
                this.gallery?.nativeElement.removeEventListener('swiperslidechange', this.onSlideChange);
                this.stopReleaseAgeTimer();
                this.stopHomebrewCopyTimer();
        }



        protected trackDownloadClick(location: 'hero' | 'pricing'): void {
                this.trackEvent('download_click', {
                        location,
                        version: this.latestVersion,
                        releaseAge: this.latestReleaseAge,
                        macOS: this.minimumMacOSVersion
                });
        }



        protected trackGitHubClick(location: 'hero' | 'footer'): void {
                this.trackEvent('github_click', {
                        location,
                        version: this.latestVersion
                });
        }



        protected trackLinkedInClick(location: 'hero' | 'footer'): void {
                this.trackEvent('linkedin_click', {
                        location,
                        profile: this.linkedInProfileUrl
                });
        }



        protected trackReleasesClick(location: 'pricing'): void {
                this.trackEvent('releases_click', {
                        location,
                        version: this.latestVersion
                });
        }



        protected async copyHomebrewCommands(): Promise<void> {
                this.stopHomebrewCopyTimer();
                try {
                        await navigator.clipboard.writeText(this.homebrewInstallCommand);
                        this.homebrewCopied = true;
                        this.homebrewCopyStatus = 'Command copied. Paste it into Terminal and press Return.';
                        this.trackEvent('homebrew_copy', {location: 'pricing'});
                } catch {
                        this.homebrewCopied = false;
                        this.homebrewCopyStatus = 'Copy was unavailable. Select the command above and copy it manually.';
                }
                this.cdr.markForCheck();
                this.homebrewCopyTimerId = window.setTimeout(() => {
                        this.homebrewCopied = false;
                        this.homebrewCopyStatus = '';
                        this.homebrewCopyTimerId = null;
                        this.cdr.markForCheck();
                }, 2_400);
        }



        protected selectHeroGalleryImage(index: number): void {
                if (index < 0 || index >= this.heroGalleryImages.length) return;
                this.heroCarouselIndex = index;
                this.gallery?.nativeElement.swiper?.slideTo(index);
                this.cdr.markForCheck();
        }



        protected showPreviousHeroGalleryImage(event?: Event): void {
                event?.preventDefault();
                event?.stopPropagation();

                const nextIndex = (this.heroCarouselIndex - 1 + this.heroGalleryImages.length) % this.heroGalleryImages.length;
                this.selectHeroGalleryImage(nextIndex);
        }



        protected showNextHeroGalleryImage(event?: Event): void {
                event?.preventDefault();
                event?.stopPropagation();

                const nextIndex = (this.heroCarouselIndex + 1) % this.heroGalleryImages.length;
                this.selectHeroGalleryImage(nextIndex);
        }



        protected trackRecentCommit(_: number, commit: RecentCommitViewModel): string {
                return commit.hash;
        }



        protected trackReleaseNoteSection(_: number, section: ReleaseNoteSection): string {
                return section.title;
        }



        protected trackReleaseNoteItem(_: number, item: string): string {
                return item;
        }



        protected showPageTip(popover: Popover, event: MouseEvent, tip: PageTip): void {
                const trigger = event.currentTarget as HTMLButtonElement;
                if (popover.overlayVisible() && this.tipTrigger === trigger) {
                        this.closePageTip(popover);
                        return;
                }

                this.activeTip = tip;
                this.tipTrigger = trigger;
                if (tip.image) {
                        this.trackEvent('screenshot_open', {image: tip.image.src});
                }
                popover.toggle(event, trigger);
        }



        protected closePageTip(popover: Popover): void {
                popover.hide();
                this.tipTrigger?.focus();
        }



        private initializeGallery(): void {
                const gallery = this.gallery?.nativeElement;
                if (!gallery) return;
                register();
                const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
                Object.assign(gallery, {
                        slidesPerView: 'auto', centeredSlides: true, spaceBetween: 20,
                        speed: reducedMotion ? 0 : 500, grabCursor: true, watchOverflow: true,
                        keyboard: {enabled: true, onlyInViewport: true},
                        a11y: {enabled: true, prevSlideMessage: 'Previous screenshot', nextSlideMessage: 'Next screenshot'}
                });
                gallery.addEventListener('swiperslidechange', this.onSlideChange);
                gallery.initialize();
        }



        private readonly onSlideChange = () => {
                this.heroCarouselIndex = this.gallery?.nativeElement.swiper?.activeIndex ?? 0;
                this.cdr.markForCheck();
        };



        private stopHomebrewCopyTimer(): void {
                if (this.homebrewCopyTimerId === null) return;
                window.clearTimeout(this.homebrewCopyTimerId);
                this.homebrewCopyTimerId = null;
        }



        private trackEvent(name: AnalyticsEventName, params: Record<string, unknown> = {}): void {
                window.gtag?.('event', name, params);
        }



        private async loadLatestRelease(): Promise<void> {
                const release = await this.gitHubService.loadLatestRelease();
                this.releaseNotesLoading = false;

                if (!release) {
                        this.applyReleaseFallback();
                        return;
                }

                const dmgAsset = release.assets.find(asset => asset.name.toLowerCase().endsWith('.dmg'));
                const releaseDate = release.published_at || release.created_at;

                this.latestVersion = release.tag_name || 'Latest release';
                const minimumMacOS = navigatorMinimumMacOS(this.latestVersion);
                if (minimumMacOS === null) {
                        this.applyReleaseFallback();
                        return;
                }
                this.minimumMacOSVersion = `macOS ${minimumMacOS}`;
                this.latestDmgUrl = dmgAsset?.browser_download_url || release.html_url || this.releasesPageUrl;
                this.latestReleaseUrl = release.html_url || this.releasesPageUrl;
                this.releaseSummary = extractReleaseSummary(release.body);
                this.releaseNoteSections = extractReleaseNoteSections(release.body);
                this.pageMetadata.updateNavigatorRelease(this.latestVersion, releaseDate, this.latestDmgUrl);

                this.applyReleaseDate(releaseDate);
                this.applyDmgDate(dmgAsset, releaseDate);
                this.cdr.markForCheck();
        }



        private applyReleaseDate(releaseDate?: string): void {
                this.latestReleaseIsoDate = releaseDate || null;
                this.latestReleaseDate = releaseDate
                    ? this.gitHubService.formatReleaseDate(releaseDate)
                    : 'Unknown release date';
                this.updateReleaseAge();

                if (releaseDate) {
                        this.startReleaseAgeTimer();
                } else {
                        this.stopReleaseAgeTimer();
                }
        }



        private applyDmgDate(asset: GitHubReleaseAsset | undefined, releaseDate?: string): void {
                const dmgDate = asset?.updated_at || asset?.created_at;
                this.latestDmgIsoDate = dmgDate || releaseDate || null;
                this.latestDmgFileDate = this.resolveDmgFileDate(releaseDate, dmgDate);
                this.updateDmgFileAge();
        }



        private resolveDmgFileDate(
            releaseDate?: string,
            dmgDate?: string
        ): string {
                this.latestDmgReleaseNote = '';
                if (!dmgDate) {
                        return releaseDate
                            ? this.gitHubService.formatReleaseDate(releaseDate)
                            : 'Unknown DMG file date';
                }

                const formattedDmg = this.gitHubService.formatReleaseDate(dmgDate);
                if (releaseDate && dmgDate !== releaseDate) {
                        const formattedRelease = this.gitHubService.formatReleaseDate(releaseDate);
                        if (formattedDmg !== formattedRelease) {
                                this.latestDmgReleaseNote = `release: ${formattedRelease}`;
                        }
                }

                return formattedDmg;
        }



        private async loadRecentCommits(): Promise<void> {
                this.recentCommits = await this.gitHubService.loadRecentCommits();
                this.recentCommitsLoading = false;
                this.cdr.markForCheck();
        }



        private startReleaseAgeTimer(): void {
                this.stopReleaseAgeTimer();

                this.releaseAgeTimerId = window.setInterval(() => {
                        this.updateReleaseAge();
                        this.updateDmgFileAge();
                        this.cdr.markForCheck();
                }, 60_000);
        }



        private stopReleaseAgeTimer(): void {
                if (this.releaseAgeTimerId === null) {
                        return;
                }

                window.clearInterval(this.releaseAgeTimerId);
                this.releaseAgeTimerId = null;
        }



        private updateReleaseAge(): void {
                if (!this.latestReleaseIsoDate) {
                        this.latestReleaseAge = 'Age unavailable';
                        return;
                }

                this.latestReleaseAge = this.gitHubService.formatReleaseAge(this.latestReleaseIsoDate);
        }



        private updateDmgFileAge(): void {
                if (!this.latestDmgIsoDate) {
                        this.latestDmgFileAge = '';
                        return;
                }

                this.latestDmgFileAge = this.gitHubService.formatReleaseAge(this.latestDmgIsoDate)
                    .replace('Released ', 'Updated ');
        }



        private applyReleaseFallback(): void {
                this.latestReleaseIsoDate = null;
                this.latestDmgIsoDate = null;
                this.stopReleaseAgeTimer();
                this.latestVersion = 'Latest release';
                this.latestDmgUrl = this.releasesPageUrl;
                this.latestReleaseUrl = this.releasesPageUrl;
                this.latestReleaseDate = 'Unknown release date';
                this.latestReleaseAge = 'Age unavailable';
                this.latestDmgFileDate = 'Unknown DMG file date';
                this.latestDmgReleaseNote = '';
                this.latestDmgFileAge = '';
                this.releaseSummary = '';
                this.releaseNoteSections = [];
                this.cdr.markForCheck();
        }
}