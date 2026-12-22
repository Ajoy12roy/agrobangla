import React, { useEffect, useMemo, useRef, useState } from 'react';
import { predictCrops, CROP_NAMES, CropScore } from './ml/predict';
import { SOIL_TEXTURE } from './soilTexture';
import { SOIL_EXTRA } from './soilExtra';
import { CLIMATE_NORMALS_2015_2024 } from './climateNormals';
import { DISTRICTS, DIVISIONS, ML_PROFILES } from './data';
import ResearchSection from './Research';
import HowItWorks from './HowItWorks';
import TrainingPage from './TrainingPage';
import ProfilePage from './ProfilePage';
import Phase2 from './Phase2';
import { MarketplaceSection, FarmerTools } from './Phase34';
import { pushRow, currentUserEmail, supabase, signOut } from './lib/supabase';
import { IntlSettings, MlTrustPanel, OfflineBanner } from './V17';
import AuthModal from './AuthModal';
import { TrustSection, AdminPage, BusinessPage, ToastHost } from './Pro';
import { track } from './lib/pro';
import { GlobalSearch, NotificationBell, DataSection } from './V12';
import { ModalGuard, ScenarioCompare, SettingsExtras } from './V14';
import { ActivityAndNext, PriceTrendCard, MlActionPlan, ProfileBadgesCard, ShortcutsAndQuick } from './V15';
import { flushQueue, pushRecent } from './lib/queue';
const CommunityPage = React.lazy(() => import('./Community'));
const ToolsPage = React.lazy(() => import('./Tools'));
import { speakText } from './voice';

type Lang = 'bn' | 'en';
type Page = 'home' | 'ml' | 'training' | 'planner' | 'market' | 'more' | 'profile' | 'business' | 'admin' | 'community' | 'tools' | 'notfound';
const ALL_PAGES: Page[] = ['home', 'ml', 'training', 'planner', 'market', 'more', 'profile', 'business', 'admin', 'community', 'tools'];
const pageFromHash = (): Page => { const raw = location.hash.replace(/^#\/?/, ''); if (!raw || raw === 'main-content') return 'home'; const h = raw as Page; return ALL_PAGES.includes(h) ? h : 'notfound'; };
type SeasonCode = 'rabi' | 'kharif1' | 'kharif2';

const T = {
  bn: {
    brand: 'এগ্রোবাংলা', tagline: 'স্মার্ট কৃষি সহায়ক', home: 'হোম', ml: 'ফসল বাছাই', training: 'এমএল ট্রেনিং', planner: 'ফসল পরিকল্পনা', market: 'বাজার দর', more: 'আরো', settings: 'সেটিংস',
    language: 'ভাষা', bangla: 'বাংলা', english: 'ইংরেজি', theme: 'থিম', lightMode: 'লাইট মোড', darkMode: 'ডার্ক মোড', large: 'বড় লেখা', lowData: 'কম ডেটা মোড',
    heroKicker: 'তথ্যভিত্তিক কৃষি সিদ্ধান্ত', heroTitle: 'মাটি বুঝুন, সঠিক ফসল বাছুন',
    heroText: 'মাটি ও আবহাওয়ার তথ্য দিয়ে উপযুক্ত ফসল, জেলাভিত্তিক আবহাওয়া, মৌসুমের পরিকল্পনা আর বাজার তথ্য — সব এক জায়গায়, সহজ বাংলায়।',
    startMl: 'ফসল বাছাই শুরু করুন', seePlanner: 'মৌসুমের ফসল দেখুন', todayWeather: 'আজকের আবহাওয়া', seasonNow: 'বর্তমান মৌসুম',
    loading: 'তথ্য আসছে…', weatherError: 'আবহাওয়ার তথ্য এখন পাওয়া যাচ্ছে না। ইন্টারনেট সংযোগ পরীক্ষা করুন।',
    source: 'তথ্যসূত্র', fetched: 'সংগ্রহের সময়', temp: 'তাপমাত্রা', humidity: 'আর্দ্রতা', rain: 'বৃষ্টি',
    summaryTitle: 'এক নজরে সেবা', summaryText: 'প্রয়োজন অনুযায়ী একটি অংশ বেছে নিন। প্রতিটি সেবা আলাদা পাতায় সাজানো।',
    cardMl: 'মাটির মান দিয়ে ফসল বাছাই', cardMlText: 'সাতটি মান বসালে সবচেয়ে উপযুক্ত ফসলগুলো দেখা যাবে।',
    cardPlanner: 'মৌসুম অনুযায়ী ফসল', cardPlannerText: 'লাউ, কুমড়া, সিমসহ মৌসুমের ফসলের নির্দেশনা।',
    cardMarket: 'বাজার ও খরচ', cardMarketText: 'সরকারি তথ্যসূত্র, নিজের দামের হিসাব ও লাভের হিসাব।',
    cardMore: 'জেলা, মাটি ও সেবা', cardMoreText: 'সব জেলার আবহাওয়া, মাটির স্তর ও হিসাবের সরঞ্জাম।',
    statDistricts: 'টি জেলার আবহাওয়া', statCrops: 'টি ফসলের মডেল', statGuide: 'টি ফসলের নির্দেশনা', statRecords: 'টি তথ্যে প্রশিক্ষিত',
    seasonCrops: 'এই মৌসুমের ফসল', seasonCropsText: 'বর্তমান মৌসুমে যেসব ফসলের নির্দেশনা মিলবে।', viewAll: 'সব দেখুন',
    districtTeaser: 'আপনার জেলার আবহাওয়া', districtTeaserText: 'বাংলাদেশের সব জেলা থেকে বেছে নিয়ে আবহাওয়া, মৌসুম ও উপযুক্ত ফসল দেখুন।', openExplorer: 'জেলা খুঁজুন',
    trainingTitle: 'মডেলটি কীভাবে শিখলো',
    mlTitle: 'মাটির জন্য সেরা ফসল', mlText: 'মাটি ও আবহাওয়ার সাতটি মান বসান, তারপর বড় সবুজ বোতামটি চাপুন।', example: 'উদাহরণের মান বসান', predict: 'ফসল খুঁজুন',
    result: 'পরামর্শ', probability: 'সম্ভাবনা', details: 'বিস্তারিত দেখুন', modelInfo: 'মডেলের তথ্য', datasetRange: 'তথ্যভাণ্ডারের সীমা',
    outRange: 'কোনো মান তথ্যভাণ্ডারের সীমার বাইরে, তাই পরামর্শ দেওয়া হয়নি।',
    extremeAcid: 'মাটি তীব্র অম্লীয়। মাটি সংশোধন ও বিশেষজ্ঞের পরামর্শ ছাড়া চাষের সিদ্ধান্ত নেবেন না।',
    extremeAlkaline: 'মাটি তীব্র ক্ষারীয়। মাটি সংশোধন ও বিশেষজ্ঞের পরামর্শ ছাড়া চাষের সিদ্ধান্ত নেবেন না।',
    lowConf: 'সেরা ফসলের সম্ভাবনা কম। বিকল্প ফসলগুলোও বিবেচনা করুন।',
    relGreen: 'নির্ভরযোগ্যতা ভালো', relYellow: 'সতর্কতা: ফলাফলে অনিশ্চয়তা আছে', relRed: 'নির্ভরযোগ্যতা বন্ধ',
    disclaimer: 'এটি সিদ্ধান্তে সহায়ক পরামর্শ, ফলনের নিশ্চয়তা নয়। মাটি পরীক্ষা ও স্থানীয় বিশেষজ্ঞের পরামর্শ দিয়ে যাচাই করুন।',
    algo: 'পদ্ধতি', trees: 'টি সিদ্ধান্ত গাছ', records: 'টি তথ্য', crops: 'টি ফসল', accuracy: 'পরীক্ষায় সঠিক হার', cvAccuracy: 'যাচাইয়ে সঠিক হার',
    whyCrop: 'কেন এই ফসল?', yourValue: 'আপনার মান', typical: 'ফসলের সাধারণ সীমা', median: 'মাঝামাঝি মান', matchIn: 'মিল আছে', matchLow: 'কম', matchHigh: 'বেশি',
    profileNote: 'সাধারণ সীমা হলো প্রশিক্ষণের তথ্যে ওই ফসলের মাঝামাঝি বেশিরভাগ মানের পরিসর। এটি কারণের প্রমাণ নয়, মিল বোঝার সহায়ক।',
    oodTitle: 'তথ্য থেকে দূরত্ব', oodText: 'আপনার মানগুলো সেরা ফসলের সাধারণ মান থেকে কতটা দূরে, তার হিসাব। দূরত্ব বেশি হলে সতর্ক থাকুন।',
    oodNear: 'কাছাকাছি', oodMid: 'মাঝারি দূরত্ব', oodFar: 'অনেক দূরে',
    probExplain: 'সম্ভাবনা মানে মডেলের আস্থা: গাছগুলোর কত অংশ এই ফসলকে সমর্থন করেছে। এটি ফলনের নিশ্চয়তা নয়।',
    seasonCaution: 'মৌসুমের সতর্কতা: মডেলের তথ্যে মৌসুমের তথ্য নেই। বর্তমান মৌসুমের সঙ্গে ফসলটি মেলে কিনা ফসল পরিকল্পনায় যাচাই করুন।',
    modelCard: 'মডেল পরিচিতি', intendedUse: 'ব্যবহার: মাটি ও আবহাওয়ার মান থেকে উপযুক্ত ফসলের প্রাথমিক ধারণা।', notUse: 'ব্যবহার নয়: ফলন, লাভ, সারের পরিমাণ বা রোগের নিশ্চয়তা।',
    dataNote: 'তথ্য: উন্মুক্ত ফসল সুপারিশ তথ্যভাণ্ডার, বাংলাদেশের মাঠে যাচাই করা হয়নি।',
    plannerTitle: 'ফসল পরিকল্পনা ও নির্দেশনা', plannerText: 'মৌসুম, বপনের সময় ও মাটির শর্ত জেনে পরিকল্পনা করুন। এটি নির্দেশনা, মডেলের পূর্বাভাস নয়।',
    cropGuide: 'ফসলের নির্দেশনা', reverse: 'ফসল অনুযায়ী মাটির শর্ত', selectCrop: 'ফসল বেছে নিন', season: 'মৌসুম', sowing: 'বপনের সময়', soil: 'মাটি', note: 'পরামর্শ',
    searchCrop: 'ফসল খুঁজুন', allSeasons: 'সব মৌসুম', compareTitle: 'আপনার মাটির সঙ্গে মিলিয়ে দেখুন', compareText: 'আপনার মাটির মান বসালে বেছে নেওয়া ফসলের সাধারণ সীমার সঙ্গে মিল দেখা যাবে।',
    matchScore: 'মিলের হিসাব', ofSeven: 'টি মান সীমার ভিতরে',
    marketTitle: 'বাজার দর ও খরচ', marketText: 'সরকারি তথ্যসূত্র থেকে দাম যাচাই করুন। এখানে নিজের সংগ্রহ করা দাম তারিখসহ রাখা যায়; সাজানো দামকে আজকের দাম বলা হয় না।',
    govSources: 'সরকারি তথ্যসূত্র', dam: 'কৃষি বিপণন অধিদপ্তর: দৈনিক বাজারদর', tcb: 'টিসিবি: দৈনিক খুচরা বাজারদর', badc: 'বিএডিসি: বীজ বিক্রির বিজ্ঞপ্তি',
    seedNote: 'বীজের দাম মৌসুম, জাত ও শ্রেণি অনুযায়ী বদলায়। সর্বশেষ সরকারি বিজ্ঞপ্তি দেখে নিন।',
    products: 'পণ্যের তালিকা', searchProduct: 'পণ্য খুঁজুন', catAll: 'সব', catVeg: 'সবজি', catFruit: 'ফল', catGrain: 'শস্য ও ডাল', catSpice: 'মসলা ও অন্যান্য',
    myPrices: 'আমার সংগ্রহ করা দাম', myPricesText: 'বাজার থেকে জেনে তারিখসহ দাম লিখে রাখুন, ধারা দেখুন।',
    product: 'পণ্য', priceKg: 'দাম (টাকা/কেজি)', marketName: 'বাজারের নাম', addPrice: 'দাম যোগ করুন', noPrices: 'এখনো কোনো দাম যোগ করা হয়নি।',
    date: 'তারিখ', remove: 'মুছুন', trend7: 'শেষ সাত দিনের ধারা', userData: 'আপনার সংগ্রহ',
    costTitle: 'খরচ ও লাভের হিসাব', land: 'জমি (শতাংশ)', seedCost: 'বীজের খরচ (টাকা)', fertCost: 'সারের খরচ (টাকা)', labourCost: 'শ্রমের খরচ (টাকা)', otherCost: 'অন্য খরচ (টাকা)',
    yieldKg: 'প্রত্যাশিত ফলন (কেজি)', sellPrice: 'বিক্রির দাম (টাকা/কেজি)', totalCost: 'মোট খরচ', perDecimal: 'প্রতি শতাংশে খরচ',
    revenue: 'প্রত্যাশিত আয়', profit: 'প্রত্যাশিত লাভ/ক্ষতি', profitNote: 'আপনার বসানো সংখ্যা থেকে হিসাব করা।',
    moreTitle: 'জেলা, মাটি ও অন্যান্য সেবা', soilTitle: 'মাটির স্তর', soilText: 'স্তরে চাপ দিলে তার কাজ জানা যাবে।',
    explorerTitle: 'জেলা অনুসন্ধান', explorerText: 'সব জেলা থেকে বেছে নিন: আবহাওয়া, মৌসুম ও মৌসুমের ফসল একসাথে।',
    searchDistrict: 'জেলা খুঁজুন', allDivisions: 'সব বিভাগ', division: 'বিভাগ', forecast: 'আগামী দিনের পূর্বাভাস',
    mapNote: 'মানচিত্রে জেলার অবস্থান দেখানো হয়েছে।',
    suitableNow: 'এই মৌসুমে উপযুক্ত নির্দেশনা', goMl: 'মাটির মান দিয়ে ফসল বাছুন', goPlanner: 'ফসল পরিকল্পনা দেখুন',
    toolsTitle: 'হিসাবের সরঞ্জাম', fertCalc: 'সারের হিসাব', fertCalcText: 'প্রতি শতাংশে হার বদলে নিজের জমির হিসাব করুন।',
    ureaRate: 'ইউরিয়া (কেজি/শতাংশ)', tspRate: 'টিএসপি (কেজি/শতাংশ)', mopRate: 'এমওপি (কেজি/শতাংশ)', totalKg: 'মোট লাগবে', kg: 'কেজি',
    irrCalc: 'সেচের পানির হিসাব', irrText: 'জমিতে কত পানি লাগবে তার ধারণা।', waterDepth: 'পানির গভীরতা (মিমি)', waterLiters: 'পানি লাগবে প্রায়', liters: 'লিটার',
    disease: 'পাতার রোগ গাইড', comingSoon: '', diseaseText: 'লক্ষণ দেখে সম্ভাব্য রোগ ও করণীয় জানুন, পাতার ছবির মান যাচাই করুন।',
    voice: 'কণ্ঠে শুনুন', voiceText: 'বর্তমান মৌসুম ও আবহাওয়ার সারাংশ শুনুন।', footer: 'এগ্রোবাংলা — তথ্যভিত্তিক কৃষি সিদ্ধান্তের সহায়ক।',
    rabi: 'রবি (শীতকাল)', kharif1: 'খরিফ-১ (গ্রীষ্ম ও প্রাক-বর্ষা)', kharif2: 'খরিফ-২ (বর্ষা)',
    nitrogen: 'নাইট্রোজেন', phosphorus: 'ফসফরাস', potassium: 'পটাশিয়াম', temperature: 'তাপমাত্রা', soilPhW2: 'মাটির অম্লতা', rainfall: 'বৃষ্টিপাত',
    refresh: 'হালনাগাদ করুন', favorite: 'পছন্দে রাখুন', favorited: 'পছন্দে আছে', favoritesOnly: 'শুধু পছন্দেরগুলো',
    clearFilters: 'ছাঁকনি মুছুন', noResults: 'কিছু পাওয়া যায়নি। খোঁজ বা ছাঁকনি বদলে দেখুন।',
    prevPhoto: 'আগের ছবি', nextPhoto: 'পরের ছবি', pausePhotos: 'ছবি থামান', playPhotos: 'ছবি চালান',
    skip: 'মূল অংশে যান', resetSettings: 'সেটিংস আগের মতো করুন', settingsSaved: 'সেটিংস সংরক্ষিত থাকে।',
    copy: 'অনুলিপি করুন', copied: 'অনুলিপি হয়েছে।', copyFailed: 'অনুলিপি করা যায়নি; লেখাটি নিজে বেছে নিন।',
    share: 'ভাগ করুন', printPdf: 'ছাপুন / পিডিএফ', reset: 'আবার শুরু করুন', history: 'আগের ফলাফল',
    clearHistory: 'সব মুছুন', restore: 'ফিরিয়ে আনুন', noHistory: 'এখনো কোনো ফলাফল সংরক্ষিত হয়নি। ফসল খুঁজলেই এখানে থাকবে।',
    weatherPreset: 'জেলার আবহাওয়া বসান', selectDistrict: 'জেলা বেছে নিন', useDistrictWeather: 'তাপমাত্রা ও আর্দ্রতা বসান',
    weatherPresetNote: 'শুধু বর্তমান তাপমাত্রা ও আর্দ্রতা বসবে। বৃষ্টিপাত বসানো হয় না, কারণ মডেলে মৌসুমের মোট বৃষ্টি লাগে, আজকের বৃষ্টি নয়।',
    presetApplied: 'তাপমাত্রা ও আর্দ্রতা বসানো হয়েছে। বাকি মান যাচাই করে ফসল খুঁজুন।',
    presetError: 'আবহাওয়া আনা যায়নি। ইন্টারনেট পরীক্ষা করে আবার চেষ্টা করুন।',
    lowDataWeather: 'কম ডেটা মোডে আবহাওয়া আনা বন্ধ আছে। সেটিংস থেকে বন্ধ করলে আবহাওয়া আসবে।',
    listenResult: 'ফলাফল শুনুন', sortBy: 'সাজান', sortName: 'নাম অনুযায়ী', sortSeason: 'মৌসুমের সংখ্যা', sortMatch: 'মাটির মিল',
    printPlan: 'পরিকল্পনা ছাপুন / পিডিএফ', copyPlan: 'পরিকল্পনা অনুলিপি করুন',
    edit: 'বদলান', cancelEdit: 'বাতিল করুন', saveChanges: 'পরিবর্তন সংরক্ষণ করুন', exportCsv: 'সিএসভি নামান',
    entryDate: 'দামের তারিখ', priceError: 'দাম শূন্যের বেশি হতে হবে।', savedMsg: 'সংরক্ষিত হয়েছে।',
    saveScenario: 'হিসাব সংরক্ষণ করুন', scenarios: 'সংরক্ষিত হিসাব', noScenarios: 'এখনো কোনো হিসাব সংরক্ষিত হয়নি।',
    uploadLeaf: 'পাতার ছবি দিন', removePhoto: 'ছবি সরান', notDiagnosis: 'নিশ্চিত নির্ণয়ের জন্য উপজেলা কৃষি অফিসে পাতা দেখান',
    leafNote: 'ছবিটি শুধু আপনার ব্রাউজারেই দেখা হয়, কোথাও পাঠানো হয় না। নিচের হিসাব ছবির রঙ ও মানের সাধারণ পর্যবেক্ষণ মাত্র — কোনো রোগের নাম বলা হয় না।',
    imageQuality: 'ছবির মান', dimensions: 'ছবির মাপ', brightness: 'উজ্জ্বলতা', greenShare: 'সবুজ অংশ', yellowShare: 'হলুদ অংশ', brownShare: 'বাদামি অংশ',
    qualityGood: 'ছবিটি পরিষ্কার ও যথেষ্ট বড়। ভবিষ্যতের মডেলের জন্য এমন ছবিই লাগবে।',
    qualityDark: 'ছবিটি অন্ধকার। দিনের আলোয় আবার তুলুন।', qualityBright: 'ছবিটি বেশি উজ্জ্বল। ছায়ায় বা কম আলোয় তুলুন।',
    qualitySmall: 'ছবিটি ছোট। পাতার কাছ থেকে বড় ছবি তুলুন।',
    futureModel: 'ভালো ছবির জন্য দিনের আলোতে, পাতার কাছ থেকে, ঝাপসা ছাড়া ছবি তুলুন।',
    invalidImage: 'ছবির ফাইল দিন (জেপিজি, পিএনজি বা ওয়েবপি)।', imageTooLarge: 'ছবিটি অনেক বড় (সর্বোচ্চ ৮ মেগাবাইট)। ছোট ছবি দিন।',
    phCheck: 'মাটির অম্লতা বুঝুন', phCheckText: 'মাটি পরীক্ষার অম্লতার মান বসালে তার অর্থ জানা যাবে। এটি সারের পরিমাণ বলে না।',
    phAcid: 'তীব্র অম্লীয় মাটি। চুন বা সংশোধনের আগে মাটি পরীক্ষা ও বিশেষজ্ঞের পরামর্শ নিন।',
    phSlightAcid: 'হালকা অম্লীয় — বেশিরভাগ ফসলের জন্য উপযোগী সীমা।',
    phNeutral: 'প্রায় নিরপেক্ষ — অনেক ফসলের জন্য ভালো।',
    phAlkaline: 'ক্ষারীয় মাটি। সংশোধনের আগে মাটি পরীক্ষা ও বিশেষজ্ঞের পরামর্শ নিন।',
    copyTools: 'হিসাব অনুলিপি করুন', prevLayer: 'আগের স্তর', nextLayer: 'পরের স্তর',
    reminderTitle: 'মৌসুমের স্মরণিকা', reminderText: 'এখানে কোনো হিসাব খোলা হয় না এবং ইমেইল পাঠানো হয় না। নিজের জন্য স্মরণিকা তৈরি করুন।',
    emailPlaceholder: 'আপনার ইমেইল ঠিকানা', mailDraft: 'নিজের মেইল অ্যাপে খসড়া খুলুন', calendarReminder: 'ক্যালেন্ডারের ফাইল নামান',
    emailError: 'সঠিক ইমেইল ঠিকানা লিখুন।', reminderNote: 'ভবিষ্যতে সার্ভার চালু হলে সাপ্তাহিক বাজারদরের ইমেইল আসতে পারে; এখন এটি শুধু নিজের স্মরণিকা।',
    openMap: 'মানচিত্রে দেখুন', openWeatherSource: 'আবহাওয়ার উৎস দেখুন', useInMl: 'এই আবহাওয়া ফসল বাছাইয়ে বসান',
    noWeatherYet: 'আবহাওয়া এলে এই বোতাম কাজ করবে।', voiceTools: 'হিসাব শুনুন',
    detailsKnow: 'বিস্তারিত জানুন', detailsResearch: 'বৈজ্ঞানিকভাবে দেখুন — মডেল কীভাবে predict করে', myLocation: 'আমার লোকেশন', locationOn: 'লোকেশন অনুযায়ী', locationOff: 'লোকেশন পাওয়া যায়নি — জেলা বেছে হালনাগাদ করুন', chooseDistrict: 'জেলা বাছুন', locating: 'লোকেশন খুঁজছি…', exploreMoreDistricts: 'আরো জেলা দেখুন', locationAsk: 'আপনার লোকেশন বুঝতে পারিনি। অনুগ্রহ করে আপনার জেলা বেছে নিন।', chooseYourDistrict: 'আপনার জেলা বেছে নিন', secondBest: 'দ্বিতীয় বিকল্প', thirdBest: 'তৃতীয় বিকল্প', soilGroup: 'মাটির মান', weatherGroup: 'আবহাওয়ার মান',
    bestForYou: 'আপনার মাটির জন্য সেরা', alternatives: 'সেরা তিনটি ফসল', resultHint: 'মান বসিয়ে “ফসল খুঁজুন” চাপলেই এখানে সেরা ফসল দেখা যাবে।',
    smallNote: 'মাটি পরীক্ষার মানের সঙ্গে মিলিয়ে চূড়ান্ত সিদ্ধান্ত নিন।',
    voiceNoBn: 'এই যন্ত্রে বাংলা কণ্ঠ পাওয়া যায়নি, তাই বাংলা পড়ে শোনানো যাচ্ছে না। যন্ত্রের সেটিংসে বাংলা কণ্ঠ যোগ করলে বাংলায় শুনতে পারবেন।',
    shareFallback: 'ভাগ করার সুবিধা নেই, তাই লেখাটি অনুলিপি হয়েছে। যেখানে পাঠাতে চান সেখানে বসিয়ে দিন।',
    nutrition: 'পুষ্টিগুণ', benefits: 'শরীরের জন্য উপকার', contains: 'এতে আছে', openPlannerDetail: 'পরিকল্পনায় বিস্তারিত দেখুন', close: 'বন্ধ করুন',
    tapCrop: 'ফসলে চাপ দিলে পুষ্টিগুণ ও উপকার জানা যাবে।', seasonInfo: 'মৌসুম', sowingInfo: 'বপনের সময়',
    footerAbout: 'মাটি ও আবহাওয়ার তথ্য দিয়ে সঠিক ফসল বাছাই, মৌসুমের পরিকল্পনা আর বাজার তথ্য — কৃষকের জন্য সহজ বাংলায়।',
    quickLinks: 'দ্রুত যান', services: 'সেবাসমূহ', dataSources: 'তথ্যসূত্র', credits: 'ছবির কৃতিত্ব',
    creditsText: 'কৃষির ছবিগুলো মুক্ত লাইসেন্সের ছবি সংগ্রহ থেকে নেওয়া।',
    footerNote: 'এই সেবা সিদ্ধান্তে সহায়ক; মাটি পরীক্ষা ও স্থানীয় কৃষি কর্মকর্তার পরামর্শের বিকল্প নয়।',
    rights: 'সর্বস্বত্ব সংরক্ষিত।',
    reminderHelpMail: 'ইমেইল বোতাম: আপনার নিজের মেইল অ্যাপে তৈরি খসড়া খুলবে। এখান থেকে কোনো ইমেইল পাঠানো বা সাবস্ক্রিপশন হয় না; পাঠাতে চাইলে খসড়া থেকে নিজে পাঠান।',
    reminderHelpCal: 'ক্যালেন্ডার বোতাম: একটি .ics ফাইল নামবে। ফাইলটি খুলে ফোন বা কম্পিউটারের ক্যালেন্ডারে যোগ করলেই স্মরণিকা তৈরি হবে।',
    mailOpened: 'খসড়া খোলার চেষ্টা করা হয়েছে। মেইল অ্যাপ না খুললে আপনার যন্ত্রে মেইল অ্যাপ সেট করা আছে কিনা দেখুন।',
    calendarSaved: 'ক্যালেন্ডারের ফাইল নামানো হয়েছে। ফাইলটি খুলে ক্যালেন্ডারে যোগ করুন।',
    scrollMore: 'নিচে আরও তথ্য আছে', wholePhoto: 'আস্ত ফসল', cutPhoto: 'কাটা অংশ', photoTap: 'ছবিতে চাপ দিলে বিবরণ দেখা যাবে',
    dashboard: 'মডেলের ফলাফল বিশ্লেষণ', dashboardText: 'মডেলটি কীভাবে যাচাই করা হয়েছে — আসল পরীক্ষার সংখ্যা দিয়ে।',
    metricCv: 'ক্রস-ভ্যালিডেশন নির্ভুলতা', metricTest: 'পরীক্ষায় নির্ভুলতা', metricF1: 'ম্যাক্রো এফ-ওয়ান',
    trainRows: 'প্রশিক্ষণের তথ্য', testRows: 'পরীক্ষার তথ্য', correctOf: 'সঠিক উত্তর',
    confusion: 'কনফিউশন ম্যাট্রিক্স (পরীক্ষার ৪৪০টি তথ্য)', confusionNote: 'প্রতিটি সারি আসল ফসল, প্রতিটি কলাম মডেলের উত্তর। মাত্র ৩টি ভুল: মাষকলাইকে ভুট্টা, মসুর ডালকে মথ বিন, ধানকে পাট বলা হয়েছে একবার করে।',
    featureImp: 'কোন মান কতটা গুরুত্বপূর্ণ', modelCompare: 'ছয়টি মডেলের তুলনা', modelName: 'মডেল',
    whatIf: 'মান বদলালে কী হয়', whatIfText: 'একটি মান বেছে স্লাইডার নাড়ান — সেরা ফসলের সম্ভাবনা কীভাবে বদলায় দেখুন। মূল ফলাফল বদলাবে না।',
    selectFeature: 'কোন মান বদলাবেন', atValue: 'এই মানে সেরা ফসল',
    radarTitle: 'সেরা তিন ফসলের সঙ্গে আপনার মাটির মিল', radarText: 'রেখাটি আপনার মান, রঙিন আকৃতিগুলো প্রতিটি ফসলের সাধারণ (মধ্যম) মান। আকৃতি যত কাছাকাছি, মিল তত বেশি।',
    yourSoil: 'আপনার মান', pdfReport: 'পিডিএফ রিপোর্ট', pdfHint: 'ছাপার জানালা খুলবে — সেখান থেকে “পিডিএফ হিসেবে সংরক্ষণ” বেছে নিন।',
    climatePreset: 'জেলার ঐতিহাসিক মৌসুমি গড় বসান', climateNoteW2: '২০২২–২০২৪ সালের একই মৌসুমের গড় (ওপেন-মেটিও সংরক্ষণাগার): তাপমাত্রা ও আর্দ্রতা দৈনিক গড়, বৃষ্টিপাত মৌসুমের গড় মাসিক মোট। মডেলের বৃষ্টিপাতের সময়কাল তথ্যে স্পষ্ট নয়, তাই বসানোর পর যাচাই করে নিন।',
    climateApplied: 'ঐতিহাসিক মৌসুমি গড় বসানো হয়েছে। মানগুলো যাচাই করে ফসল খুঁজুন।',
    climateError: 'ঐতিহাসিক আবহাওয়া আনা যায়নি। ইন্টারনেট পরীক্ষা করে আবার চেষ্টা করুন।',
    guideSource: 'তথ্যসূত্র: বাংলাদেশ কৃষি গবেষণা ইনস্টিটিউট ও কৃষি সম্প্রসারণ অধিদপ্তরের সাধারণ নির্দেশনা',
    seasonFit: 'বর্তমান মৌসুমের সঙ্গে মেলে', seasonMismatch: 'বর্তমান মৌসুমের সঙ্গে মিলছে না — বপনের সময় যাচাই করুন',
    seasonUnknown: 'এই ফসলের মৌসুম নির্দেশিকায় নেই — স্থানীয়ভাবে যাচাই করুন',
    seasonContextNote: 'মৌসুমের মিল নির্দেশনা থেকে — মডেলের সম্ভাবনার সঙ্গে মেশানো হয়নি।', soilTextureTitle: 'মাটির ধরন (মানচিত্রের হিসাব)', sand: 'বালি', silt: 'পলি', clay: 'কাদা', soilTextureNote: 'সয়েলগ্রিডস মানচিত্রের হিসাব (জেলা সদর, ০–৩০ সেমি) — মাঠের মাটি পরীক্ষা নয়। সূত্র: আইএসআরআইসি সয়েলগ্রিডস, সিসি বাই ৪.০।', soilExtraTitleW2: 'মাটির pH ও জৈব কার্বন (মানচিত্রের হিসাব)', soilPhW2b: 'pH', soilSocW2: 'জৈব কার্বন', soilTotalNW2: 'মোট নাইট্রোজেন', soilExtraNoteW2: 'সয়েলগ্রিডস মানচিত্রের হিসাব — মাঠের পরীক্ষা নয়; মোট নাইট্রোজেন মডেলের N ইনপুট নয়।', climateTitleW2: 'মৌসুমের গড় আবহাওয়া (২০১৫–২০২৪)', climateNoteW2b: 'ERA5 পুনর্বিশ্লেষণের ১০ বছরের গড় (Open-Meteo, CC BY 4.0) — স্টেশনের রেকর্ড নয়।', seasonFitShort: 'মৌসুমে মেলে', seasonMismatchShort: 'মৌসুমে মিলছে না', seasonUnknownShort: 'মৌসুম অজানা',
    occlusionTitle: 'কোন মান বদলালে ফলাফল সবচেয়ে বদলায়', occlusionText: 'প্রতিটি মান একবার করে তথ্যভাণ্ডারের মধ্যম মানে বসিয়ে মডেল আবার চালানো হয়েছে। সম্ভাবনা যত কমে, ওই মান এই ফলাফলে তত বেশি ভূমিকা রেখেছে। এটি মডেলের আচরণের হিসাব, মাটির কারণের প্রমাণ নয়।', probDrop: 'সম্ভাবনা কমে',
    contribTitle: 'কোন মান ফলাফলকে সমর্থন করছে', contribText: 'প্রতিটি মান সেরা ফসলের সাধারণ (মধ্যম) মান থেকে কত দূরে। ছোট দণ্ড মানে কাছাকাছি মিল; এটি কারণের প্রমাণ নয়, মিলের হিসাব।',
    supports: 'সমর্থন করছে', pullsAway: 'দূরে টানছে',
    calibTitle: 'সম্ভাবনা মানে কী', calibText: 'সম্ভাবনা হলো এই একটি উত্তরে মডেলের আস্থা; নির্ভুলতা হলো পুরো পরীক্ষায় সঠিক উত্তরের হার (৪৪০টির মধ্যে ৪৩৭টি)। দুটি এক নয়।',
    confBandLow: 'কম আস্থা', confBandMid: 'মাঝারি আস্থা', confBandHigh: 'বেশি আস্থা',
    modelVersion: 'মডেল সংস্করণ', dataProvenance: 'তথ্যের উৎস: ক্যাগল ক্রপ রেকমেন্ডেশন ডেটাসেট (২,২০০ রেকর্ড, ২২ ফসল, প্রতি ফসলে ১০০টি)। বাংলাদেশের মাঠের তথ্য নয়।',
    oodDetail: 'সীমার বাইরের মান আটকে দেওয়া হয়; সাধারণ সীমার বাইরের মান বেশি হলে নির্ভরযোগ্যতা হলুদ হয়।',
    sowCalendar: 'বপনের ক্যালেন্ডার', sowCalendarText: 'মাস বেছে নিলে ওই মাসে বপন শুরু হয় এমন ফসল দেখা যাবে। বপনের সময় নির্দেশিকা থেকে নেওয়া সাধারণ ধারণা; জাত ও এলাকা অনুযায়ী বদলাতে পারে।',
    monthNames: 'জানুয়ারি,ফেব্রুয়ারি,মার্চ,এপ্রিল,মে,জুন,জুলাই,আগস্ট,সেপ্টেম্বর,অক্টোবর,নভেম্বর,ডিসেম্বর',
    sowThisMonth: 'এই মাসে বপনের ফসল', compareTwo: 'দুটি ফসল পাশাপাশি তুলনা করুন', compareTwoText: 'দুটি ফসল বেছে নিলে মৌসুম, বপন, মাটি আর আপনার মাটির মিল পাশাপাশি দেখা যাবে।',
    firstCrop: 'প্রথম ফসল', secondCrop: 'দ্বিতীয় ফসল',
    priceAmount: 'দাম (টাকা)', priceUnit: 'একক', unitKg: 'কেজি', unitMaund: 'মণ (৪০ কেজি)', unitQuintal: 'কুইন্টাল (১০০ কেজি)', unitPiece: 'পিস',
    priceSource: 'তথ্যের উৎস', sourceOwn: 'নিজে বাজারে দেখেছি', sourceDam: 'কৃষি বিপণন অধিদপ্তর', sourceTcb: 'টিসিবি', sourceTrader: 'ব্যবসায়ীর কাছ থেকে শুনেছি',
    perKgEquals: 'কেজি প্রতি দাঁড়ায়', priceRequired: 'দাম, বাজারের নাম, তারিখ ও উৎস — সব দিতে হবে, নাহলে দামটি যাচাই করা যায় না।',
    changePrev: 'আগের দামের তুলনায়', noChange: 'আগের দাম নেই', marketGuide: 'দাম লেখার নিয়ম: কোন বাজারে, কোন তারিখে, কোন এককে দাম জেনেছেন তা লিখুন। একক বদলালে কেজি প্রতি দাম নিজে হিসাব হবে। সরকারি দাম দেখতে উপরের তথ্যসূত্রে যান — এখানকার দাম আপনার নিজের সংগ্রহ, আজকের সরকারি দাম নয়।',
    moreIntro: 'এখানে জেলার আবহাওয়া, মাটির তথ্য আর হিসাবের সরঞ্জাম একসাথে। দরকারি অংশটি বেছে নিন।',
    toolDistrict: 'জেলার আবহাওয়া', toolDistrictText: '৬৪ জেলার আবহাওয়া, মৌসুম ও মৌসুমের ফসল।',
    toolSoil: 'মাটির স্তর ও অম্লতা', toolSoilText: 'মাটির স্তর চিনুন, অম্লতার মানের অর্থ বুঝুন।',
    toolCalc: 'সার ও সেচের হিসাব', toolCalcText: 'জমি অনুযায়ী সার ও পানির পরিমাণের ধারণা।',
    toolConvert: 'একক বদলান', toolConvertText: 'বিঘা, শতাংশ, একর আর কেজি-মণ একে অপরের হিসাবে বদলান।',
    toolSeason: 'মৌসুমের ক্যালেন্ডার', toolSeasonText: 'কোন মাসে কোন মৌসুম, আর এখন কোন ফসল বপনের সময়।',
    toolDisease: 'পাতার রোগ গাইড', toolDiseaseText: 'লক্ষণ, করণীয় ও পাতার ছবির মান যাচাই।',
    converterTitle: 'জমি ও ওজনের একক বদলান', converterText: 'একটি ঘরে সংখ্যা বসালে বাকিগুলো নিজে হিসাব হবে। ১ বিঘা = ৩৩ শতাংশ (বাংলাদেশে প্রচলিত), ১ একর = ১০০ শতাংশ, ১ মণ = ৪০ কেজি।',
    bigha: 'বিঘা', decimal: 'শতাংশ', acre: 'একর', maund: 'মণ',
    bagCalc: 'বস্তা হিসাবে সার', bagSize: 'বস্তার মাপ (কেজি)', bagsNeeded: 'বস্তা লাগবে প্রায়',
    seasonCalendarTitle: 'মৌসুমের ক্যালেন্ডার', nowMarker: 'এখন',
  },
  en: {
    brand: 'AgroBangla', tagline: 'Smart farming assistant', home: 'Home', ml: 'Crop Choice', training: 'ML Training', planner: 'Crop Planner', market: 'Market Prices', more: 'More', settings: 'Settings',
    language: 'Language', bangla: 'Bangla', english: 'English', theme: 'Theme', lightMode: 'Light mode', darkMode: 'Dark mode', large: 'Large text', lowData: 'Low-data mode',
    heroKicker: 'Data-driven farming decisions', heroTitle: 'Understand soil, choose the right crop',
    heroText: 'Suitable crops, district weather, seasonal planning and market information from soil and weather data — all in one place, in simple language.',
    startMl: 'Start crop choice', seePlanner: 'See seasonal crops', todayWeather: "Today's weather", seasonNow: 'Current season',
    loading: 'Loading…', weatherError: 'Weather data is unavailable right now. Please check your internet connection.',
    source: 'Source', fetched: 'Fetched at', temp: 'Temperature', humidity: 'Humidity', rain: 'Rain',
    summaryTitle: 'Services at a glance', summaryText: 'Choose the section you need. Each service has its own page.',
    cardMl: 'Choose crops from soil values', cardMlText: 'Enter seven values to see the most suitable crops.',
    cardPlanner: 'Crops by season', cardPlannerText: 'Guidance for bottle gourd, pumpkin, beans and seasonal crops.',
    cardMarket: 'Market and costs', cardMarketText: 'Government sources, your own price records and profit calculation.',
    cardMore: 'Districts, soil and services', cardMoreText: 'Weather for every district, soil layers and calculators.',
    statDistricts: 'districts with weather', statCrops: 'crops in the model', statGuide: 'crops in the guide', statRecords: 'training records',
    seasonCrops: 'Crops for this season', seasonCropsText: 'Guidance crops that fit the current season.', viewAll: 'View all',
    districtTeaser: 'Weather for your district', districtTeaserText: 'Pick any district in Bangladesh to see weather, season and suitable crops.', openExplorer: 'Explore districts',
    trainingTitle: 'How the model learned',
    mlTitle: 'Best crop for your soil', mlText: 'Enter the seven soil and weather values, then press the big green button.', example: 'Fill example values', predict: 'Find crops',
    result: 'Recommendation', probability: 'Probability', details: 'View details', modelInfo: 'Model information', datasetRange: 'Dataset range',
    outRange: 'A value is outside the dataset range, so no recommendation was given.',
    extremeAcid: 'The soil is strongly acidic. Do not decide planting without soil correction and expert advice.',
    extremeAlkaline: 'The soil is strongly alkaline. Do not decide planting without soil correction and expert advice.',
    lowConf: 'The top crop probability is low. Consider the alternatives too.',
    relGreen: 'Good reliability', relYellow: 'Caution: the result is uncertain', relRed: 'Reliability blocked',
    disclaimer: 'This is decision support, not a yield guarantee. Verify with soil testing and local expert advice.',
    algo: 'Method', trees: 'decision trees', records: 'records', crops: 'crops', accuracy: 'Test accuracy', cvAccuracy: 'Cross-validation accuracy',
    whyCrop: 'Why this crop?', yourValue: 'Your value', typical: 'Typical range for the crop', median: 'Median', matchIn: 'Within range', matchLow: 'Below', matchHigh: 'Above',
    profileNote: 'The typical range is where most training values for this crop fall. It helps compare, it is not proof of cause.',
    oodTitle: 'Distance from training data', oodText: 'How far your values are from the top crop’s typical values. Be careful when the distance is large.',
    oodNear: 'Close', oodMid: 'Moderate distance', oodFar: 'Far away',
    probExplain: 'Probability is model confidence: the share of trees supporting this crop. It is not a yield guarantee.',
    seasonCaution: 'Season caution: the model data has no season feature. Check in the crop planner whether this crop fits the current season.',
    modelCard: 'Model card', intendedUse: 'Use: a first idea of suitable crops from soil and weather values.', notUse: 'Not for: yield, profit, fertilizer dose or disease certainty.',
    dataNote: 'Data: open crop recommendation dataset, not field-validated in Bangladesh.',
    plannerTitle: 'Crop planner and guide', plannerText: 'Plan with season, sowing time and soil conditions. This is guidance, not a model prediction.',
    cropGuide: 'Crop guide', reverse: 'Soil conditions by crop', selectCrop: 'Select a crop', season: 'Season', sowing: 'Sowing time', soil: 'Soil', note: 'Advice',
    searchCrop: 'Search crops', allSeasons: 'All seasons', compareTitle: 'Compare with your soil', compareText: 'Enter your soil values to see the match against the selected crop’s typical range.',
    matchScore: 'Match', ofSeven: 'values within range',
    marketTitle: 'Market prices and costs', marketText: 'Check prices from government sources. You can keep your own collected prices with dates here; sample numbers are never presented as today’s prices.',
    govSources: 'Government sources', dam: 'Department of Agricultural Marketing: daily market prices', tcb: 'Trading Corporation of Bangladesh: daily retail prices', badc: 'Bangladesh Agricultural Development Corporation: seed sale notices',
    seedNote: 'Seed prices vary by season, variety and class. Check the latest government notice.',
    products: 'Product list', searchProduct: 'Search products', catAll: 'All', catVeg: 'Vegetables', catFruit: 'Fruits', catGrain: 'Grains and pulses', catSpice: 'Spices and others',
    myPrices: 'Prices I collected', myPricesText: 'Record market prices with dates and see the trend.',
    product: 'Product', priceKg: 'Price (taka/kg)', marketName: 'Market name', addPrice: 'Add price', noPrices: 'No prices added yet.',
    date: 'Date', remove: 'Delete', trend7: 'Last seven days trend', userData: 'Your collection',
    costTitle: 'Cost and profit calculator', land: 'Land (decimal)', seedCost: 'Seed cost (taka)', fertCost: 'Fertilizer cost (taka)', labourCost: 'Labour cost (taka)', otherCost: 'Other cost (taka)',
    yieldKg: 'Expected yield (kg)', sellPrice: 'Selling price (taka/kg)', totalCost: 'Total cost', perDecimal: 'Cost per decimal',
    revenue: 'Expected revenue', profit: 'Expected profit/loss', profitNote: 'Calculated from the numbers you entered.',
    moreTitle: 'Districts, soil and other services', soilTitle: 'Soil layers', soilText: 'Select a layer to learn what it does.',
    explorerTitle: 'District explorer', explorerText: 'Pick any district: weather, season and seasonal crops together.',
    searchDistrict: 'Search districts', allDivisions: 'All divisions', division: 'Division', forecast: 'Coming days forecast',
    mapNote: 'District positions are shown on the map.',
    suitableNow: 'Guidance suitable this season', goMl: 'Choose crops from soil values', goPlanner: 'Open crop planner',
    toolsTitle: 'Calculators', fertCalc: 'Fertilizer calculator', fertCalcText: 'Adjust the rate per decimal to calculate for your land.',
    ureaRate: 'Urea (kg/decimal)', tspRate: 'TSP (kg/decimal)', mopRate: 'MoP (kg/decimal)', totalKg: 'Total needed', kg: 'kg',
    irrCalc: 'Irrigation water calculator', irrText: 'An estimate of water needed for the land.', waterDepth: 'Water depth (mm)', waterLiters: 'Water needed about', liters: 'litres',
    disease: 'Leaf disease guide', comingSoon: '', diseaseText: 'Match symptoms to likely diseases and actions, and check leaf photo quality.',
    voice: 'Listen by voice', voiceText: 'Hear a summary of the current season and weather.', footer: 'AgroBangla — support for data-driven farming decisions.',
    rabi: 'Rabi (winter)', kharif1: 'Kharif-1 (summer and pre-monsoon)', kharif2: 'Kharif-2 (monsoon)',
    nitrogen: 'Nitrogen', phosphorus: 'Phosphorus', potassium: 'Potassium', temperature: 'Temperature', soilPhW2: 'Soil pH', rainfall: 'Rainfall',
    refresh: 'Refresh', favorite: 'Save as favourite', favorited: 'Favourited', favoritesOnly: 'Favourites only',
    clearFilters: 'Clear filters', noResults: 'Nothing found. Try a different search or filter.',
    prevPhoto: 'Previous photo', nextPhoto: 'Next photo', pausePhotos: 'Pause photos', playPhotos: 'Play photos',
    skip: 'Skip to main content', resetSettings: 'Reset settings', settingsSaved: 'Settings are saved.',
    copy: 'Copy', copied: 'Copied.', copyFailed: 'Copy failed; please select the text manually.',
    share: 'Share', printPdf: 'Print / PDF', reset: 'Reset', history: 'Previous results',
    clearHistory: 'Clear all', restore: 'Restore', noHistory: 'No saved results yet. Run a prediction and it will appear here.',
    weatherPreset: 'Fill from district weather', selectDistrict: 'Select a district', useDistrictWeather: 'Fill temperature and humidity',
    weatherPresetNote: 'Only current temperature and humidity are filled. Rainfall is not filled, because the model needs seasonal total rainfall, not today’s rain.',
    presetApplied: 'Temperature and humidity filled. Check the other values, then find crops.',
    presetError: 'Weather could not be loaded. Check your internet and try again.',
    lowDataWeather: 'Weather loading is off in low-data mode. Turn it off in settings to load weather.',
    listenResult: 'Listen to result', sortBy: 'Sort by', sortName: 'Name', sortSeason: 'Number of seasons', sortMatch: 'Soil match',
    printPlan: 'Print plan / PDF', copyPlan: 'Copy plan',
    edit: 'Edit', cancelEdit: 'Cancel', saveChanges: 'Save changes', exportCsv: 'Export CSV',
    entryDate: 'Price date', priceError: 'Price must be greater than zero.', savedMsg: 'Saved.',
    saveScenario: 'Save calculation', scenarios: 'Saved calculations', noScenarios: 'No saved calculations yet.',
    uploadLeaf: 'Add a leaf photo', removePhoto: 'Remove photo', notDiagnosis: 'For a confirmed diagnosis, show the leaf at your upazila agriculture office',
    leafNote: 'The photo stays in your browser and is sent nowhere. The figures below are a basic observation of colour and quality only — no disease is named.',
    imageQuality: 'Image quality', dimensions: 'Image size', brightness: 'Brightness', greenShare: 'Green share', yellowShare: 'Yellow share', brownShare: 'Brown share',
    qualityGood: 'The photo is clear and large enough for a good look at the leaf.',
    qualityDark: 'The photo is dark. Retake it in daylight.', qualityBright: 'The photo is too bright. Retake it in softer light.',
    qualitySmall: 'The photo is small. Take a larger photo closer to the leaf.',
    futureModel: 'For a good photo, shoot in daylight, close to the leaf, without blur.',
    invalidImage: 'Please choose an image file (JPG, PNG or WebP).', imageTooLarge: 'The image is too large (maximum 8 MB). Choose a smaller one.',
    phCheck: 'Understand soil pH', phCheckText: 'Enter a soil-test pH value to see what it means. This does not give a fertilizer dose.',
    phAcid: 'Strongly acidic soil. Get a soil test and expert advice before liming or correction.',
    phSlightAcid: 'Slightly acidic — a suitable range for most crops.',
    phNeutral: 'Near neutral — good for many crops.',
    phAlkaline: 'Alkaline soil. Get a soil test and expert advice before correction.',
    copyTools: 'Copy calculations', prevLayer: 'Previous layer', nextLayer: 'Next layer',
    reminderTitle: 'Season reminder', reminderText: 'No account is created and no email is sent here. Create a reminder for yourself.',
    emailPlaceholder: 'Your email address', mailDraft: 'Open draft in my mail app', calendarReminder: 'Download calendar file',
    emailError: 'Please enter a valid email address.', reminderNote: 'A weekly market-price email may come when a server exists; for now this is only your own reminder.',
    openMap: 'View on map', openWeatherSource: 'View weather source', useInMl: 'Use this weather in crop choice',
    noWeatherYet: 'This button works once weather has loaded.', voiceTools: 'Listen to calculations',
    detailsKnow: 'Learn more', detailsResearch: 'View scientifically — how the model predicts', myLocation: 'My location', locationOn: 'By your location', locationOff: 'Location unavailable — choose a district and update', chooseDistrict: 'Choose district', locating: 'Finding location…', exploreMoreDistricts: 'Explore more districts', locationAsk: 'We could not detect your location. Please choose your district.', chooseYourDistrict: 'Choose your district', secondBest: 'Second option', thirdBest: 'Third option', soilGroup: 'Soil values', weatherGroup: 'Weather values',
    bestForYou: 'Best for your soil', alternatives: 'Top three crops', resultHint: 'Enter the values and press “Find crops” to see the best crop here.',
    smallNote: 'Match this with a soil-test report before your final decision.',
    voiceNoBn: 'No Bangla voice was found on this device, so Bangla readout is unavailable. Add a Bangla voice in device settings to hear Bangla.',
    shareFallback: 'Sharing is not available here, so the text was copied. Paste it where you want to send it.',
    nutrition: 'Nutrition', benefits: 'Benefits for the body', contains: 'Contains', openPlannerDetail: 'View details in planner', close: 'Close',
    tapCrop: 'Tap a crop to see its nutrition and benefits.', seasonInfo: 'Season', sowingInfo: 'Sowing time',
    footerAbout: 'The right crop from soil and weather data, seasonal planning and market information — in simple language for farmers.',
    quickLinks: 'Quick links', services: 'Services', dataSources: 'Data sources', credits: 'Photo credits',
    creditsText: 'Farming photos come from free-licence photo collections.',
    footerNote: 'This service supports decisions; it does not replace soil testing or local agriculture officer advice.',
    rights: 'All rights reserved.',
    reminderHelpMail: 'Email button: opens a ready draft in your own mail app. Nothing is sent or subscribed here; send it yourself from the draft if you wish.',
    reminderHelpCal: 'Calendar button: downloads an .ics file. Open it and add it to your phone or computer calendar to create the reminder.',
    mailOpened: 'The draft was requested. If no mail app opened, check that a mail app is set up on your device.',
    calendarSaved: 'Calendar file downloaded. Open it and add it to your calendar.',
    scrollMore: 'More information below', wholePhoto: 'Whole crop', cutPhoto: 'Cut section', photoTap: 'Tap a photo to see its details',
    dashboard: 'Model performance analysis', dashboardText: 'How the model was validated — with the real test numbers.',
    metricCv: 'Cross-validation accuracy', metricTest: 'Test accuracy', metricF1: 'Macro F1',
    trainRows: 'Training records', testRows: 'Test records', correctOf: 'correct answers',
    confusion: 'Confusion matrix (440 test records)', confusionNote: 'Each row is the actual crop, each column the model answer. Only 3 mistakes: black gram read as maize, lentil as moth beans, rice as jute — once each.',
    featureImp: 'How important each value is', modelCompare: 'Comparison of six models', modelName: 'Model',
    whatIf: 'What if a value changes', whatIfText: 'Pick a value and move the slider to see how the top crop probability changes. Your main result stays unchanged.',
    selectFeature: 'Value to change', atValue: 'Best crop at this value',
    radarTitle: 'Your soil vs the top three crops', radarText: 'The line is your values; the coloured shapes are each crop’s typical (median) values. Closer shapes mean a closer match.',
    yourSoil: 'Your values', pdfReport: 'PDF report', pdfHint: 'A print window will open — choose “Save as PDF” there.',
    climatePreset: 'Fill district historical seasonal averages', climateNoteW2: 'Same-season averages for 2022–2024 (Open-Meteo archive): temperature and humidity are daily averages, rainfall is the average monthly total in the season. The dataset does not state its rainfall period clearly, so check the values after filling.',
    climateApplied: 'Historical seasonal averages filled. Check the values, then find crops.',
    climateError: 'Historical weather could not be loaded. Check your internet and try again.',
    guideSource: 'Source: general guidance from Bangladesh Agricultural Research Institute and Department of Agricultural Extension',
    seasonFit: 'Fits the current season', seasonMismatch: 'Does not fit the current season — check sowing time',
    seasonUnknown: 'Season not listed in the guide for this crop — verify locally',
    seasonContextNote: 'Season fit is from the guide — not merged into the model probability.', soilTextureTitle: 'Soil texture (map estimate)', sand: 'Sand', silt: 'Silt', clay: 'Clay', soilTextureNote: 'SoilGrids map estimate (district HQ, 0–30 cm) — not a field soil test. Source: ISRIC SoilGrids, CC BY 4.0.', soilExtraTitleW2: 'Soil pH & organic carbon (map estimate)', soilPhW2b: 'pH', soilSocW2: 'Organic carbon', soilTotalNW2: 'Total nitrogen', soilExtraNoteW2: 'SoilGrids map estimate — not a field test; total nitrogen is not the model N input.', climateTitleW2: 'Season climate average (2015–2024)', climateNoteW2b: '10-year ERA5 reanalysis mean via Open-Meteo (CC BY 4.0) — not a station record.', seasonFitShort: 'In season', seasonMismatchShort: 'Out of season', seasonUnknownShort: 'Season unknown',
    occlusionTitle: 'Which value changes the result most', occlusionText: 'Each value was replaced once with the dataset median and the model re-run. The bigger the probability drop, the more that value drove this result. This measures model behaviour, not soil causation.', probDrop: 'probability drop',
    contribTitle: 'Which values support the result', contribText: 'How far each value is from the top crop’s typical (median) value. A short bar means a close match; this is a match measure, not proof of cause.',
    supports: 'Supports', pullsAway: 'Pulls away',
    calibTitle: 'What probability means', calibText: 'Probability is the model’s confidence in this one answer; accuracy is the share of correct answers across the whole test (437 of 440). They are not the same.',
    confBandLow: 'Low confidence', confBandMid: 'Medium confidence', confBandHigh: 'High confidence',
    modelVersion: 'Model version', dataProvenance: 'Data source: Kaggle Crop Recommendation Dataset (2,200 records, 22 crops, 100 per crop). Not Bangladesh field data.',
    oodDetail: 'Out-of-range values are blocked; several values outside the typical range turn reliability yellow.',
    sowCalendar: 'Sowing calendar', sowCalendarText: 'Pick a month to see crops whose sowing starts that month. Sowing times are general guidance and can vary by variety and area.',
    monthNames: 'January,February,March,April,May,June,July,August,September,October,November,December',
    sowThisMonth: 'Crops to sow this month', compareTwo: 'Compare two crops side by side', compareTwoText: 'Pick two crops to compare season, sowing, soil and match with your soil.',
    firstCrop: 'First crop', secondCrop: 'Second crop',
    priceAmount: 'Price (taka)', priceUnit: 'Unit', unitKg: 'kg', unitMaund: 'maund (40 kg)', unitQuintal: 'quintal (100 kg)', unitPiece: 'piece',
    priceSource: 'Price source', sourceOwn: 'Saw it myself at the market', sourceDam: 'Department of Agricultural Marketing', sourceTcb: 'TCB', sourceTrader: 'Heard from a trader',
    perKgEquals: 'Works out per kg', priceRequired: 'Price, market name, date and source are all required, otherwise the price cannot be verified.',
    changePrev: 'Compared with previous price', noChange: 'No previous price', marketGuide: 'How to record a price: write which market, which date and which unit. Changing the unit converts to per-kg automatically. For official prices use the sources above — prices here are your own records, not today’s official price.',
    moreIntro: 'District weather, soil information and calculators together. Pick the part you need.',
    toolDistrict: 'District weather', toolDistrictText: 'Weather, season and seasonal crops for 64 districts.',
    toolSoil: 'Soil layers & acidity', toolSoilText: 'Know the soil layers and what an acidity value means.',
    toolCalc: 'Fertilizer & irrigation', toolCalcText: 'Estimate fertilizer and water for your land.',
    toolConvert: 'Unit converter', toolConvertText: 'Convert bigha, decimal, acre and kg–maund.',
    toolSeason: 'Season calendar', toolSeasonText: 'Which season falls in which month, and what to sow now.',
    toolDisease: 'Leaf disease guide', toolDiseaseText: 'Symptoms, actions and leaf photo quality check.',
    converterTitle: 'Land & weight unit converter', converterText: 'Type in one box and the rest calculate automatically. 1 bigha = 33 decimal (common in Bangladesh), 1 acre = 100 decimal, 1 maund = 40 kg.',
    bigha: 'Bigha', decimal: 'Decimal', acre: 'Acre', maund: 'Maund',
    bagCalc: 'Fertilizer in bags', bagSize: 'Bag size (kg)', bagsNeeded: 'Bags needed (approx.)',
    seasonCalendarTitle: 'Season calendar', nowMarker: 'Now',
  },
} as const;

interface GuideCrop { icon: string; bn: string; en: string; seasons: SeasonCode[]; sowBn: string; sowEn: string; soilBn: string; soilEn: string; noteBn: string; noteEn: string; profile: [number, number][]; }
const GUIDE: GuideCrop[] = [
  { icon: '🥒', bn: 'লাউ', en: 'Bottle gourd', seasons: ['rabi'], sowBn: 'আগস্ট–নভেম্বর', sowEn: 'August–November', soilBn: 'দোআঁশ মাটি ভালো', soilEn: 'Loamy soil is best', noteBn: 'মাচা ও পর্যাপ্ত জৈব সার দিন।', noteEn: 'Provide a trellis and enough organic manure.', profile: [[60,110],[30,60],[40,70],[20,30],[60,85],[5.5,6.8],[80,160]] },
  { icon: '🎃', bn: 'মিষ্টি কুমড়া', en: 'Sweet pumpkin', seasons: ['rabi','kharif1','kharif2'], sowBn: 'জাত অনুযায়ী মাঘ, বৈশাখ বা শ্রাবণ', sowEn: 'Magh, Baishakh or Shrabon by variety', soilBn: 'দোআঁশ মাটি ভালো', soilEn: 'Loamy soil is best', noteBn: 'পানি জমে এমন জায়গা এড়িয়ে চলুন।', noteEn: 'Avoid waterlogged places.', profile: [[50,100],[30,60],[40,70],[20,32],[55,80],[5.5,6.8],[60,140]] },
  { icon: '🫘', bn: 'সিম', en: 'Country bean', seasons: ['rabi'], sowBn: 'জুনের মাঝামাঝি–সেপ্টেম্বর', sowEn: 'Mid-June–September', soilBn: 'দোআঁশ মাটি ভালো', soilEn: 'Loamy soil is best', noteBn: 'মাচা দিন; অতিরিক্ত নাইট্রোজেন সার লাগে না।', noteEn: 'Provide support; excess nitrogen fertilizer is not needed.', profile: [[20,50],[30,60],[30,60],[18,28],[55,80],[5.5,6.5],[60,130]] },
  { icon: '🥬', bn: 'বাঁধাকপি', en: 'Cabbage', seasons: ['rabi'], sowBn: 'সেপ্টেম্বর–অক্টোবর চারা তৈরি', sowEn: 'Raise seedlings in September–October', soilBn: 'উর্বর দোআঁশ মাটি', soilEn: 'Fertile loamy soil', noteBn: 'নিয়মিত সেচ ও আগাছা নিয়ন্ত্রণ করুন।', noteEn: 'Irrigate regularly and control weeds.', profile: [[80,130],[40,70],[50,90],[15,24],[60,85],[5.5,6.5],[50,110]] },
  { icon: '🥦', bn: 'ফুলকপি', en: 'Cauliflower', seasons: ['rabi'], sowBn: 'আগস্ট–অক্টোবর চারা তৈরি', sowEn: 'Raise seedlings in August–October', soilBn: 'উর্বর দোআঁশ মাটি', soilEn: 'Fertile loamy soil', noteBn: 'ঠান্ডা আবহাওয়ায় ভালো ফলন হয়।', noteEn: 'Yields well in cool weather.', profile: [[80,130],[40,70],[50,90],[15,24],[60,85],[5.5,6.5],[50,110]] },
  { icon: '🍅', bn: 'টমেটো', en: 'Tomato', seasons: ['rabi'], sowBn: 'আগস্ট–সেপ্টেম্বর চারা তৈরি', sowEn: 'Raise seedlings in August–September', soilBn: 'দোআঁশ মাটি ভালো', soilEn: 'Loamy soil is best', noteBn: 'খুঁটি ও ছাঁটাই ফলন বাড়ায়।', noteEn: 'Staking and pruning improve yield.', profile: [[60,110],[40,70],[50,90],[18,28],[55,80],[5.5,6.8],[50,120]] },
  { icon: '🥔', bn: 'আলু', en: 'Potato', seasons: ['rabi'], sowBn: 'নভেম্বর–ডিসেম্বর', sowEn: 'November–December', soilBn: 'ঝুরঝুরে বেলে দোআঁশ মাটি', soilEn: 'Loose sandy loam', noteBn: 'রোগমুক্ত বীজ আলু ব্যবহার করুন।', noteEn: 'Use disease-free seed potatoes.', profile: [[80,130],[40,80],[60,110],[15,24],[55,80],[5.0,6.5],[40,100]] },
  { icon: '🥕', bn: 'গাজর', en: 'Carrot', seasons: ['rabi'], sowBn: 'অক্টোবর–নভেম্বর', sowEn: 'October–November', soilBn: 'গভীর ঝুরঝুরে মাটি', soilEn: 'Deep loose soil', noteBn: 'পাথর ও শক্ত ঢেলা সরিয়ে বপন করুন।', noteEn: 'Remove stones and hard clods before sowing.', profile: [[50,90],[30,60],[50,90],[15,24],[55,80],[5.5,6.8],[40,100]] },
  { icon: '🍆', bn: 'বেগুন', en: 'Brinjal', seasons: ['rabi','kharif1','kharif2'], sowBn: 'জাত অনুযায়ী প্রায় সারা বছর', sowEn: 'Almost year-round by variety', soilBn: 'দোআঁশ মাটি ভালো', soilEn: 'Loamy soil is best', noteBn: 'ডগা ও ফল ছিদ্রকারী পোকার দিকে খেয়াল রাখুন।', noteEn: 'Watch for shoot and fruit borer.', profile: [[70,120],[40,70],[50,90],[20,32],[55,85],[5.5,6.8],[60,150]] },
  { icon: '🌶️', bn: 'মরিচ', en: 'Chilli', seasons: ['rabi','kharif1'], sowBn: 'আগস্ট–সেপ্টেম্বর বা জানুয়ারি–ফেব্রুয়ারি', sowEn: 'August–September or January–February', soilBn: 'দোআঁশ মাটি ভালো', soilEn: 'Loamy soil is best', noteBn: 'পানি জমলে গাছ মরে যেতে পারে।', noteEn: 'Waterlogging can kill the plants.', profile: [[60,110],[40,70],[50,90],[20,32],[55,80],[5.5,6.8],[50,120]] },
  { icon: '🧅', bn: 'পেঁয়াজ', en: 'Onion', seasons: ['rabi'], sowBn: 'অক্টোবর–নভেম্বর চারা তৈরি', sowEn: 'Raise seedlings in October–November', soilBn: 'ঝুরঝুরে দোআঁশ মাটি', soilEn: 'Loose loamy soil', noteBn: 'আগাছা মুক্ত রাখা খুব জরুরি।', noteEn: 'Keeping the field weed-free is essential.', profile: [[60,110],[40,70],[50,90],[15,26],[55,80],[5.5,6.8],[40,100]] },
  { icon: '🧄', bn: 'রসুন', en: 'Garlic', seasons: ['rabi'], sowBn: 'অক্টোবর–নভেম্বর', sowEn: 'October–November', soilBn: 'ঝুরঝুরে দোআঁশ মাটি', soilEn: 'Loose loamy soil', noteBn: 'বড় কোয়া বীজ হিসেবে বেছে নিন।', noteEn: 'Choose large cloves as seed.', profile: [[60,110],[40,70],[50,90],[14,24],[55,80],[5.5,6.8],[40,100]] },
  { icon: '🌼', bn: 'সরিষা', en: 'Mustard', seasons: ['rabi'], sowBn: 'অক্টোবর–নভেম্বর', sowEn: 'October–November', soilBn: 'দোআঁশ মাটি ভালো', soilEn: 'Loamy soil is best', noteBn: 'আমন ধানের পর স্বল্পমেয়াদি ফসল হিসেবে ভালো।', noteEn: 'Good short-duration crop after Aman rice.', profile: [[50,100],[30,60],[30,60],[15,26],[50,75],[5.5,7.0],[30,90]] },
  { icon: '🌾', bn: 'গম', en: 'Wheat', seasons: ['rabi'], sowBn: 'নভেম্বরের মাঝামাঝি–ডিসেম্বর', sowEn: 'Mid-November–December', soilBn: 'দোআঁশ মাটি ভালো', soilEn: 'Loamy soil is best', noteBn: 'দেরিতে বপনে ফলন কমে যায়।', noteEn: 'Late sowing reduces yield.', profile: [[70,120],[30,60],[30,60],[14,24],[50,75],[5.5,7.0],[30,90]] },
  { icon: '🌽', bn: 'ভুট্টা', en: 'Maize', seasons: ['rabi','kharif1'], sowBn: 'নভেম্বর–জানুয়ারি বা মার্চ–এপ্রিল', sowEn: 'November–January or March–April', soilBn: 'দোআঁশ মাটি ভালো', soilEn: 'Loamy soil is best', noteBn: 'পর্যাপ্ত সার ও সেচে ফলন বাড়ে।', noteEn: 'Adequate fertilizer and irrigation raise yield.', profile: [[80,130],[40,70],[40,80],[18,30],[55,85],[5.5,7.0],[60,140]] },
  { icon: '🥒', bn: 'করলা', en: 'Bitter gourd', seasons: ['kharif1','kharif2'], sowBn: 'ফেব্রুয়ারি–মার্চ বা জুন–জুলাই', sowEn: 'February–March or June–July', soilBn: 'দোআঁশ মাটি ভালো', soilEn: 'Loamy soil is best', noteBn: 'মাচা দিলে ফল সোজা ও সুন্দর হয়।', noteEn: 'A trellis gives straighter fruit.', profile: [[50,100],[30,60],[40,70],[22,34],[60,90],[5.5,6.8],[80,180]] },
  { icon: '🌿', bn: 'ঢেঁড়স', en: 'Okra', seasons: ['kharif1','kharif2'], sowBn: 'ফেব্রুয়ারি–মার্চ', sowEn: 'February–March', soilBn: 'দোআঁশ মাটি ভালো', soilEn: 'Loamy soil is best', noteBn: 'নিয়মিত তুললে নতুন ফল আসতে থাকে।', noteEn: 'Regular picking keeps new fruit coming.', profile: [[50,100],[30,60],[40,70],[22,35],[55,85],[5.5,6.8],[60,150]] },
  { icon: '🍈', bn: 'পেঁপে', en: 'Papaya', seasons: ['kharif1','kharif2','rabi'], sowBn: 'ফেব্রুয়ারি–মার্চ বা সেপ্টেম্বর–অক্টোবর', sowEn: 'February–March or September–October', soilBn: 'পানি নিষ্কাশন ভালো এমন মাটি', soilEn: 'Well-drained soil', noteBn: 'গোড়ায় পানি জমলে গাছ পচে যায়।', noteEn: 'Water at the base rots the plant.', profile: [[60,110],[40,70],[50,90],[22,34],[60,90],[5.5,6.8],[80,180]] },
  { icon: '🍌', bn: 'কলা', en: 'Banana', seasons: ['kharif1','kharif2','rabi'], sowBn: 'প্রায় সারা বছর, বর্ষা এড়িয়ে', sowEn: 'Almost year-round, avoiding peak monsoon', soilBn: 'উর্বর দোআঁশ মাটি', soilEn: 'Fertile loamy soil', noteBn: 'প্রচুর জৈব সার ও পানি লাগে।', noteEn: 'Needs plenty of organic manure and water.', profile: [[80,130],[40,80],[80,140],[22,34],[65,95],[5.5,6.8],[100,220]] },
  { icon: '🥭', bn: 'আম', en: 'Mango', seasons: ['kharif1'], sowBn: 'কলম চারা রোপণ: মে–জুন বা জুলাই–আগস্ট', sowEn: 'Plant grafts in May–June or July–August', soilBn: 'গভীর দোআঁশ মাটি', soilEn: 'Deep loamy soil', noteBn: 'ফল ধরতে কয়েক বছর লাগে; ধৈর্য দরকার।', noteEn: 'Fruiting takes a few years; patience needed.', profile: [[40,90],[20,50],[40,80],[22,36],[50,80],[5.5,7.0],[60,150]] },
  { icon: '🍉', bn: 'তরমুজ', en: 'Watermelon', seasons: ['rabi','kharif1'], sowBn: 'জানুয়ারি–ফেব্রুয়ারি', sowEn: 'January–February', soilBn: 'বেলে দোআঁশ মাটি', soilEn: 'Sandy loam', noteBn: 'চর ও বেলে জমিতে ভালো হয়।', noteEn: 'Does well on char and sandy land.', profile: [[60,110],[30,60],[50,90],[22,34],[55,85],[5.5,6.8],[40,110]] },
  { icon: '🥬', bn: 'মূলা', en: 'Radish', seasons: ['rabi'], sowBn: 'সেপ্টেম্বর–নভেম্বর', sowEn: 'September–November', soilBn: 'ঝুরঝুরে মাটি', soilEn: 'Loose soil', noteBn: 'দ্রুত ফসল; অল্প দিনেই তোলা যায়।', noteEn: 'A quick crop, ready in a short time.', profile: [[50,90],[30,60],[40,80],[15,26],[55,85],[5.5,6.8],[40,100]] },
  { icon: '🥬', bn: 'পালং শাক', en: 'Spinach', seasons: ['rabi'], sowBn: 'অক্টোবর–ডিসেম্বর', sowEn: 'October–December', soilBn: 'উর্বর দোআঁশ মাটি', soilEn: 'Fertile loamy soil', noteBn: 'ঠান্ডায় পাতা বড় ও নরম হয়।', noteEn: 'Leaves grow large and tender in cool weather.', profile: [[60,110],[30,60],[40,80],[14,24],[55,85],[5.5,6.8],[40,100]] },
  { icon: '🌾', bn: 'ধান', en: 'Rice', seasons: ['rabi','kharif1','kharif2'], sowBn: 'বোরো: ডিসেম্বর–জানুয়ারি, আমন: জুন–জুলাই', sowEn: 'Boro: December–January, Aman: June–July', soilBn: 'এঁটেল দোআঁশ মাটি', soilEn: 'Clay loam', noteBn: 'জাত ও মৌসুম অনুযায়ী সময় বদলায়।', noteEn: 'Timing varies by variety and season.', profile: [[60,110],[30,60],[30,60],[20,32],[70,95],[5.0,6.8],[120,280]] },
  { icon: '🫛', bn: 'মটরশুঁটি', en: 'Green pea', seasons: ['rabi'], sowBn: 'অক্টোবর–নভেম্বর', sowEn: 'October–November', soilBn: 'দোআঁশ মাটি ভালো', soilEn: 'Loamy soil is best', noteBn: 'ঠান্ডা আবহাওয়ায় শুঁটি ভালো ধরে; মাচা দিলে সুবিধা হয়।', noteEn: 'Pods set well in cool weather; support helps.', profile: [[20,50],[30,60],[30,60],[13,24],[55,80],[5.5,6.8],[40,100]] },
  { icon: '🌿', bn: 'ধনেপাতা', en: 'Coriander', seasons: ['rabi'], sowBn: 'অক্টোবর–ডিসেম্বর', sowEn: 'October–December', soilBn: 'ঝুরঝুরে উর্বর মাটি', soilEn: 'Loose fertile soil', noteBn: 'অল্প জায়গায় দ্রুত ফসল; নিয়মিত হালকা সেচ দিন।', noteEn: 'A quick crop in small spaces; water lightly and often.', profile: [[40,80],[30,60],[30,60],[15,26],[55,80],[5.5,6.8],[40,90]] },
  { icon: '🥦', bn: 'ব্রকলি', en: 'Broccoli', seasons: ['rabi'], sowBn: 'সেপ্টেম্বর–অক্টোবর চারা তৈরি', sowEn: 'Raise seedlings in September–October', soilBn: 'উর্বর দোআঁশ মাটি', soilEn: 'Fertile loamy soil', noteBn: 'ঠান্ডায় মাথা শক্ত ও সবুজ থাকে।', noteEn: 'Heads stay firm and green in cool weather.', profile: [[80,130],[40,70],[50,90],[14,24],[60,85],[5.5,6.8],[50,110]] },
  { icon: '🫘', bn: 'মসুর ডাল', en: 'Lentil', seasons: ['rabi'], sowBn: 'অক্টোবর–নভেম্বর', sowEn: 'October–November', soilBn: 'দোআঁশ মাটি, পানি জমে না এমন', soilEn: 'Loamy, well-drained soil', noteBn: 'আমন ধানের পর স্বল্প পানিতে হয়; মাটিতে নাইট্রোজেন যোগ করে।', noteEn: 'Grows after Aman rice with little water; adds nitrogen to soil.', profile: [[15,40],[30,60],[30,60],[15,26],[50,75],[5.5,7.0],[30,90]] },
  { icon: '🫘', bn: 'ছোলা', en: 'Chickpea', seasons: ['rabi'], sowBn: 'অক্টোবর–নভেম্বর', sowEn: 'October–November', soilBn: 'বেলে দোআঁশ মাটি', soilEn: 'Sandy loam', noteBn: 'শুকনো জমিতে ভালো হয়; বেশি পানি ক্ষতি করে।', noteEn: 'Does well on dry land; excess water harms it.', profile: [[15,40],[30,60],[30,60],[15,28],[45,70],[5.5,7.0],[30,90]] },
  { icon: '🫘', bn: 'রাজমা', en: 'Kidney bean', seasons: ['rabi'], sowBn: 'নভেম্বর–ডিসেম্বর', sowEn: 'November–December', soilBn: 'ঝুরঝুরে দোআঁশ মাটি', soilEn: 'Loose loamy soil', noteBn: 'ঠান্ডা ও শুকনো আবহাওয়ায় ভালো ফলন হয়।', noteEn: 'Yields well in cool, dry weather.', profile: [[30,60],[40,70],[40,70],[15,26],[55,80],[5.5,6.8],[50,110]] },
  { icon: '🍈', bn: 'বাঙ্গি', en: 'Muskmelon', seasons: ['rabi','kharif1'], sowBn: 'জানুয়ারি–ফেব্রুয়ারি', sowEn: 'January–February', soilBn: 'বেলে দোআঁশ মাটি', soilEn: 'Sandy loam', noteBn: 'চর ও বেলে জমিতে মিষ্টি ফল হয়।', noteEn: 'Sweet fruit on char and sandy land.', profile: [[50,100],[30,60],[50,90],[22,34],[55,85],[5.5,6.8],[40,110]] },
  { icon: '🌻', bn: 'সূর্যমুখী', en: 'Sunflower', seasons: ['rabi','kharif1'], sowBn: 'নভেম্বর–ডিসেম্বর বা জানুয়ারি–ফেব্রুয়ারি', sowEn: 'November–December or January–February', soilBn: 'দোআঁশ মাটি ভালো', soilEn: 'Loamy soil is best', noteBn: 'তেল ফসল; মৌমাছি পরাগায়নে সাহায্য করে।', noteEn: 'An oil crop; bees help pollination.', profile: [[50,100],[30,60],[40,80],[18,30],[50,80],[5.5,7.0],[40,110]] },
];

const CROP_PHOTOS: Record<string, string> = {
  'Bottle gourd': 'bottle-gourd', 'Sweet pumpkin': 'sweet-pumpkin', 'Country bean': 'country-bean',
  Cabbage: 'cabbage', Cauliflower: 'cauliflower', Tomato: 'tomato', Potato: 'potato', Carrot: 'carrot',
  Brinjal: 'brinjal', Chilli: 'chilli', Onion: 'onion', Garlic: 'garlic', Mustard: 'mustard',
  Wheat: 'wheat', Maize: 'maize', 'Bitter gourd': 'bitter-gourd', Okra: 'okra', Papaya: 'papaya', Banana: 'banana',
  Mango: 'mango', Watermelon: 'watermelon', Radish: 'radish', Spinach: 'spinach', Rice: 'rice',
  'Green pea': 'pea', Coriander: 'coriander', Broccoli: 'broccoli', Lentil: 'lentil', Chickpea: 'chickpea',
  'Kidney bean': 'kidney-bean', Muskmelon: 'muskmelon', Sunflower: 'sunflower',
};
const CROP_CUT = new Set(['bottle-gourd', 'sweet-pumpkin', 'country-bean', 'cabbage', 'cauliflower', 'tomato', 'garlic', 'bitter-gourd', 'papaya', 'banana', 'mango']);
const ML_CROP_PHOTOS: Record<string, string> = Object.fromEntries(
  ['apple','banana','blackgram','chickpea','coconut','coffee','cotton','grapes','jute','kidneybeans','lentil','maize','mango','mothbeans','mungbean','muskmelon','orange','papaya','pigeonpeas','pomegranate','rice','watermelon']
    .map((c) => [c, `images/ml-close/${c}.jpg`]),
);
const ML_CROP_SEASONS: Record<string, SeasonCode[] | null> = {
  rice: ['rabi','kharif1','kharif2'], maize: ['rabi','kharif1'], jute: ['kharif1','kharif2'],
  cotton: ['kharif1','kharif2'], chickpea: ['rabi'], lentil: ['rabi'], blackgram: ['kharif1','kharif2'],
  mungbean: ['kharif1','kharif2'], mothbeans: null, pigeonpeas: ['kharif1','kharif2'],
  kidneybeans: ['rabi'], banana: ['rabi','kharif1','kharif2'], mango: ['kharif1','kharif2'],
  grapes: null, watermelon: ['rabi','kharif1'], muskmelon: ['rabi','kharif1'], apple: null,
  orange: ['kharif2','rabi'], papaya: ['rabi','kharif1','kharif2'], coconut: ['rabi','kharif1','kharif2'],
  pomegranate: null, coffee: ['rabi'],
};
const seasonFitOf = (crop: string): boolean | null => {
  const seasons = ML_CROP_SEASONS[crop];
  return seasons ? seasons.includes(seasonCode()) : null;
};
const MODEL_CLASSES = ['apple','banana','blackgram','chickpea','coconut','coffee','cotton','grapes','jute','kidneybeans','lentil','maize','mango','mothbeans','mungbean','muskmelon','orange','papaya','pigeonpeas','pomegranate','rice','watermelon'];
const CONFUSION_ERRORS: Record<string, string> = { blackgram: 'maize', lentil: 'mothbeans', rice: 'jute' };
const FEATURE_IMPORTANCE = [0.1039, 0.1537, 0.1792, 0.0758, 0.2119, 0.0539, 0.2215];
const MODEL_COMPARISON = [
  { name: 'Random Forest', cv: 99.49, test: 99.32, f1: 99.32 },
  { name: 'Gradient Boosting', cv: 98.98, test: 98.86, f1: 98.87 },
  { name: 'Decision Tree', cv: 98.52, test: 97.95, f1: 97.94 },
  { name: 'SVM (RBF)', cv: 97.61, test: 98.41, f1: 98.40 },
  { name: 'Logistic Regression', cv: 96.76, test: 97.27, f1: 97.25 },
  { name: 'KNN (k=5)', cv: 96.59, test: 97.95, f1: 97.93 },
];
const NUTRITION: Record<string, { nBn: string[]; nEn: string[]; bBn: string[]; bEn: string[] }> = {
  'Bottle gourd': { nBn: ['প্রচুর পানি','আঁশ','ভিটামিন সি','পটাশিয়াম'], nEn: ['Plenty of water','Fibre','Vitamin C','Potassium'], bBn: ['গরমে শরীর ঠান্ডা ও সতেজ রাখতে সাহায্য করে','হজমে সহায়ক হালকা খাবার','কম ক্যালোরি, ওজন নিয়ন্ত্রণে সহায়ক হতে পারে'], bEn: ['Helps the body stay cool and hydrated in heat','A light food that supports digestion','Low in calories, may support weight control'] },
  'Sweet pumpkin': { nBn: ['বিটা-ক্যারোটিন','ভিটামিন এ','আঁশ','পটাশিয়াম'], nEn: ['Beta-carotene','Vitamin A','Fibre','Potassium'], bBn: ['চোখের স্বাস্থ্য রক্ষায় সহায়ক','রোগ প্রতিরোধ ক্ষমতা সমর্থন করে','আঁশ হজমে সাহায্য করে'], bEn: ['Supports eye health','Supports the immune system','Fibre helps digestion'] },
  'Country bean': { nBn: ['উদ্ভিজ্জ প্রোটিন','আঁশ','ফোলেট','আয়রন'], nEn: ['Plant protein','Fibre','Folate','Iron'], bBn: ['শরীর গঠনে প্রোটিনের ভালো উৎস','আঁশ পেট পরিষ্কার রাখতে সাহায্য করে','রক্তের স্বাস্থ্যে সহায়ক পুষ্টি দেয়'], bEn: ['A good protein source for the body','Fibre helps keep digestion regular','Provides nutrients that support blood health'] },
  'Cabbage': { nBn: ['ভিটামিন সি','ভিটামিন কে','আঁশ','ফোলেট'], nEn: ['Vitamin C','Vitamin K','Fibre','Folate'], bBn: ['রোগ প্রতিরোধ ক্ষমতা সমর্থন করে','হাড়ের স্বাস্থ্যে সহায়ক','কম ক্যালোরিতে পেট ভরায়'], bEn: ['Supports the immune system','Supports bone health','Filling with few calories'] },
  'Cauliflower': { nBn: ['ভিটামিন সি','আঁশ','ফোলেট','কোলিন'], nEn: ['Vitamin C','Fibre','Folate','Choline'], bBn: ['রোগ প্রতিরোধ ক্ষমতা সমর্থন করে','হজমে সহায়ক','মস্তিষ্কের স্বাস্থ্যে সহায়ক পুষ্টি দেয়'], bEn: ['Supports the immune system','Supports digestion','Provides nutrients that support brain health'] },
  'Tomato': { nBn: ['লাইকোপেন','ভিটামিন সি','পটাশিয়াম','ভিটামিন এ'], nEn: ['Lycopene','Vitamin C','Potassium','Vitamin A'], bBn: ['ত্বক ও চোখের স্বাস্থ্যে সহায়ক','হৃদ্‌যন্ত্রের স্বাস্থ্য সমর্থন করে','রোগ প্রতিরোধ ক্ষমতায় সহায়ক'], bEn: ['Supports skin and eye health','Supports heart health','Supports the immune system'] },
  'Potato': { nBn: ['শর্করা','পটাশিয়াম','ভিটামিন সি','আঁশ (খোসাসহ)'], nEn: ['Carbohydrates','Potassium','Vitamin C','Fibre (with skin)'], bBn: ['শরীরে শক্তি জোগায়','পটাশিয়াম রক্তচাপের ভারসাম্যে সহায়ক','সহজে হজম হয়'], bEn: ['Provides energy','Potassium supports healthy blood pressure balance','Easy to digest'] },
  'Carrot': { nBn: ['বিটা-ক্যারোটিন','ভিটামিন এ','আঁশ','পটাশিয়াম'], nEn: ['Beta-carotene','Vitamin A','Fibre','Potassium'], bBn: ['চোখের দৃষ্টি রক্ষায় সহায়ক','ত্বকের স্বাস্থ্য সমর্থন করে','আঁশ হজমে সাহায্য করে'], bEn: ['Supports eye vision','Supports skin health','Fibre helps digestion'] },
  'Brinjal': { nBn: ['আঁশ','অ্যান্থোসায়ানিন','পটাশিয়াম','ভিটামিন বি'], nEn: ['Fibre','Anthocyanins','Potassium','B vitamins'], bBn: ['হৃদ্‌যন্ত্রের স্বাস্থ্য সমর্থন করে','কম ক্যালোরি, ওজন নিয়ন্ত্রণে সহায়ক হতে পারে','আঁশ হজমে সাহায্য করে'], bEn: ['Supports heart health','Low in calories, may support weight control','Fibre helps digestion'] },
  'Chilli': { nBn: ['ক্যাপসাইসিন','ভিটামিন সি','ভিটামিন এ'], nEn: ['Capsaicin','Vitamin C','Vitamin A'], bBn: ['খাবারে রুচি বাড়ায়','রোগ প্রতিরোধ ক্ষমতা সমর্থন করে','পরিমিত খেলে বিপাকক্রিয়ায় সহায়ক হতে পারে'], bEn: ['Adds appetite to food','Supports the immune system','In moderation may support metabolism'] },
  'Onion': { nBn: ['কোয়েরসেটিন','ভিটামিন সি','আঁশ'], nEn: ['Quercetin','Vitamin C','Fibre'], bBn: ['হৃদ্‌যন্ত্রের স্বাস্থ্য সমর্থন করে','রোগ প্রতিরোধ ক্ষমতায় সহায়ক','অন্ত্রের ভালো ব্যাকটেরিয়াকে সাহায্য করে'], bEn: ['Supports heart health','Supports the immune system','Feeds helpful gut bacteria'] },
  'Garlic': { nBn: ['অ্যালিসিন','ম্যাঙ্গানিজ','ভিটামিন বি৬'], nEn: ['Allicin','Manganese','Vitamin B6'], bBn: ['রোগ প্রতিরোধ ক্ষমতা সমর্থন করে','হৃদ্‌যন্ত্রের স্বাস্থ্যে সহায়ক','খাবারের স্বাদ বাড়ায়'], bEn: ['Supports the immune system','Supports heart health','Improves food flavour'] },
  'Mustard': { nBn: ['স্বাস্থ্যকর তেল','ওমেগা-৩','ভিটামিন ই'], nEn: ['Healthy oils','Omega-3','Vitamin E'], bBn: ['হৃদ্‌যন্ত্রের স্বাস্থ্য সমর্থন করে','ত্বক ও চুলের যত্নে ব্যবহৃত হয়','রান্নায় সুগন্ধ আনে'], bEn: ['Supports heart health','Used for skin and hair care','Adds aroma to cooking'] },
  'Wheat': { nBn: ['শর্করা','আঁশ (আটা)','প্রোটিন','বি ভিটামিন'], nEn: ['Carbohydrates','Fibre (whole flour)','Protein','B vitamins'], bBn: ['শরীরে শক্তি জোগায়','আঁশ হজমে সাহায্য করে','দীর্ঘক্ষণ পেট ভরা রাখে'], bEn: ['Provides energy','Fibre helps digestion','Keeps you full for longer'] },
  'Maize': { nBn: ['শর্করা','আঁশ','ভিটামিন বি','লুটিন'], nEn: ['Carbohydrates','Fibre','B vitamins','Lutein'], bBn: ['শক্তির ভালো উৎস','চোখের স্বাস্থ্যে সহায়ক','আঁশ হজমে সাহায্য করে'], bEn: ['A good energy source','Supports eye health','Fibre helps digestion'] },
  'Bitter gourd': { nBn: ['ভিটামিন সি','আঁশ','ফোলেট','পটাশিয়াম'], nEn: ['Vitamin C','Fibre','Folate','Potassium'], bBn: ['রক্তে শর্করার ভারসাম্য সমর্থন করতে পারে','হজমে সহায়ক','কম ক্যালোরি'], bEn: ['May support healthy blood-sugar balance','Supports digestion','Low in calories'] },
  'Okra': { nBn: ['আঁশ','ভিটামিন সি','ফোলেট','ভিটামিন কে'], nEn: ['Fibre','Vitamin C','Folate','Vitamin K'], bBn: ['হজমে সহায়ক','হাড়ের স্বাস্থ্য সমর্থন করে','রক্তে শর্করার ভারসাম্যে সহায়ক হতে পারে'], bEn: ['Supports digestion','Supports bone health','May support blood-sugar balance'] },
  'Papaya': { nBn: ['ভিটামিন সি','ভিটামিন এ','প্যাপেইন এনজাইম','আঁশ'], nEn: ['Vitamin C','Vitamin A','Papain enzyme','Fibre'], bBn: ['হজমে বিশেষভাবে সহায়ক','ত্বক ও চোখের স্বাস্থ্য সমর্থন করে','রোগ প্রতিরোধ ক্ষমতায় সহায়ক'], bEn: ['Especially supports digestion','Supports skin and eye health','Supports the immune system'] },
  'Banana': { nBn: ['পটাশিয়াম','ভিটামিন বি৬','শর্করা','আঁশ'], nEn: ['Potassium','Vitamin B6','Carbohydrates','Fibre'], bBn: ['তৎক্ষণাৎ শক্তি দেয়','পেশির কাজে সহায়ক','হজমে সাহায্য করে'], bEn: ['Gives quick energy','Supports muscle function','Helps digestion'] },
  'Mango': { nBn: ['ভিটামিন এ','ভিটামিন সি','আঁশ','অ্যান্টিঅক্সিডেন্ট'], nEn: ['Vitamin A','Vitamin C','Fibre','Antioxidants'], bBn: ['চোখ ও ত্বকের স্বাস্থ্য সমর্থন করে','রোগ প্রতিরোধ ক্ষমতায় সহায়ক','হজমে সাহায্য করে'], bEn: ['Supports eye and skin health','Supports the immune system','Helps digestion'] },
  'Watermelon': { nBn: ['প্রচুর পানি','লাইকোপেন','ভিটামিন সি'], nEn: ['Plenty of water','Lycopene','Vitamin C'], bBn: ['গরমে শরীরে পানির ঘাটতি পূরণে সাহায্য করে','হৃদ্‌যন্ত্রের স্বাস্থ্য সমর্থন করে','সতেজ অনুভূতি দেয়'], bEn: ['Helps hydration in heat','Supports heart health','Feels refreshing'] },
  'Radish': { nBn: ['ভিটামিন সি','আঁশ','প্রচুর পানি'], nEn: ['Vitamin C','Fibre','Plenty of water'], bBn: ['হজমে সহায়ক','কম ক্যালোরি','রোগ প্রতিরোধ ক্ষমতা সমর্থন করে'], bEn: ['Supports digestion','Low in calories','Supports the immune system'] },
  'Spinach': { nBn: ['আয়রন','ভিটামিন কে','ফোলেট','ভিটামিন এ'], nEn: ['Iron','Vitamin K','Folate','Vitamin A'], bBn: ['রক্তের স্বাস্থ্যে সহায়ক','হাড় মজবুত রাখতে সাহায্য করে','চোখের স্বাস্থ্য সমর্থন করে'], bEn: ['Supports blood health','Helps keep bones strong','Supports eye health'] },
  'Rice': { nBn: ['শর্করা','শক্তি','বি ভিটামিন (লাল চালে বেশি)'], nEn: ['Carbohydrates','Energy','B vitamins (more in brown rice)'], bBn: ['প্রধান শক্তির উৎস','সহজে হজম হয়','সব খাবারের সঙ্গে মানিয়ে যায়'], bEn: ['The main energy source','Easy to digest','Pairs with every meal'] },
  'Green pea': { nBn: ['উদ্ভিজ্জ প্রোটিন','আঁশ','ভিটামিন সি','ভিটামিন কে'], nEn: ['Plant protein','Fibre','Vitamin C','Vitamin K'], bBn: ['শরীর গঠনে প্রোটিনের উৎস','আঁশ হজমে সাহায্য করে','রোগ প্রতিরোধ ক্ষমতা সমর্থন করে'], bEn: ['A protein source for the body','Fibre helps digestion','Supports the immune system'] },
  'Coriander': { nBn: ['ভিটামিন কে','ভিটামিন সি','অ্যান্টিঅক্সিডেন্ট'], nEn: ['Vitamin K','Vitamin C','Antioxidants'], bBn: ['খাবারে সুগন্ধ ও রুচি বাড়ায়','হাড়ের স্বাস্থ্যে সহায়ক পুষ্টি দেয়','হজমে সহায়ক হতে পারে'], bEn: ['Adds aroma and appetite to food','Provides nutrients supporting bone health','May support digestion'] },
  'Broccoli': { nBn: ['ভিটামিন সি','ভিটামিন কে','আঁশ','ফোলেট'], nEn: ['Vitamin C','Vitamin K','Fibre','Folate'], bBn: ['রোগ প্রতিরোধ ক্ষমতা সমর্থন করে','হাড়ের স্বাস্থ্যে সহায়ক','আঁশ হজমে সাহায্য করে'], bEn: ['Supports the immune system','Supports bone health','Fibre helps digestion'] },
  'Lentil': { nBn: ['উদ্ভিজ্জ প্রোটিন','আয়রন','আঁশ','ফোলেট'], nEn: ['Plant protein','Iron','Fibre','Folate'], bBn: ['প্রোটিনের সস্তা ও ভালো উৎস','রক্তের স্বাস্থ্যে সহায়ক','দীর্ঘক্ষণ পেট ভরা রাখে'], bEn: ['An affordable good protein source','Supports blood health','Keeps you full for longer'] },
  'Chickpea': { nBn: ['উদ্ভিজ্জ প্রোটিন','আঁশ','আয়রন','ম্যাঙ্গানিজ'], nEn: ['Plant protein','Fibre','Iron','Manganese'], bBn: ['শক্তি ও প্রোটিন জোগায়','আঁশ হজমে সাহায্য করে','রক্তে শর্করার ভারসাম্যে সহায়ক হতে পারে'], bEn: ['Provides energy and protein','Fibre helps digestion','May support blood-sugar balance'] },
  'Kidney bean': { nBn: ['উদ্ভিজ্জ প্রোটিন','আঁশ','আয়রন','পটাশিয়াম'], nEn: ['Plant protein','Fibre','Iron','Potassium'], bBn: ['প্রোটিনের ভালো উৎস','হৃদ্‌যন্ত্রের স্বাস্থ্য সমর্থন করে','ভালো করে সেদ্ধ করে খেতে হয়'], bEn: ['A good protein source','Supports heart health','Must be cooked thoroughly before eating'] },
  'Muskmelon': { nBn: ['প্রচুর পানি','ভিটামিন এ','ভিটামিন সি','পটাশিয়াম'], nEn: ['Plenty of water','Vitamin A','Vitamin C','Potassium'], bBn: ['গরমে শরীর ঠান্ডা রাখতে সাহায্য করে','চোখ ও ত্বকের স্বাস্থ্য সমর্থন করে','সতেজ অনুভূতি দেয়'], bEn: ['Helps the body stay cool in heat','Supports eye and skin health','Feels refreshing'] },
  'Sunflower': { nBn: ['স্বাস্থ্যকর তেল','ভিটামিন ই','প্রোটিন (বীজে)'], nEn: ['Healthy oils','Vitamin E','Protein (in seeds)'], bBn: ['বীজের তেল হৃদ্‌যন্ত্রের স্বাস্থ্য সমর্থন করে','ত্বকের স্বাস্থ্যে সহায়ক পুষ্টি দেয়','মৌমাছির জন্য ফুল উপকারী'], bEn: ['Seed oil supports heart health','Provides nutrients supporting skin health','Flowers benefit bees'] },
};

const PRODUCTS: { bn: string; en: string; cat: 'veg' | 'fruit' | 'grain' | 'spice'; icon: string }[] = [
  { bn: 'আলু', en: 'Potato', cat: 'veg', icon: '🥔' }, { bn: 'পেঁয়াজ', en: 'Onion', cat: 'veg', icon: '🧅' },
  { bn: 'টমেটো', en: 'Tomato', cat: 'veg', icon: '🍅' }, { bn: 'বেগুন', en: 'Brinjal', cat: 'veg', icon: '🍆' },
  { bn: 'বাঁধাকপি', en: 'Cabbage', cat: 'veg', icon: '🥬' }, { bn: 'ফুলকপি', en: 'Cauliflower', cat: 'veg', icon: '🥦' },
  { bn: 'লাউ', en: 'Bottle gourd', cat: 'veg', icon: '🥒' }, { bn: 'করলা', en: 'Bitter gourd', cat: 'veg', icon: '🥒' },
  { bn: 'ঢেঁড়স', en: 'Okra', cat: 'veg', icon: '🌿' }, { bn: 'গাজর', en: 'Carrot', cat: 'veg', icon: '🥕' },
  { bn: 'আম', en: 'Mango', cat: 'fruit', icon: '🥭' }, { bn: 'কলা', en: 'Banana', cat: 'fruit', icon: '🍌' },
  { bn: 'পেঁপে', en: 'Papaya', cat: 'fruit', icon: '🍈' }, { bn: 'তরমুজ', en: 'Watermelon', cat: 'fruit', icon: '🍉' },
  { bn: 'আনারস', en: 'Pineapple', cat: 'fruit', icon: '🍍' }, { bn: 'লিচু', en: 'Litchi', cat: 'fruit', icon: '🍒' },
  { bn: 'ধান', en: 'Paddy rice', cat: 'grain', icon: '🌾' }, { bn: 'গম', en: 'Wheat', cat: 'grain', icon: '🌾' },
  { bn: 'ভুট্টা', en: 'Maize', cat: 'grain', icon: '🌽' }, { bn: 'মসুর ডাল', en: 'Lentil', cat: 'grain', icon: '🫘' },
  { bn: 'মরিচ', en: 'Chilli', cat: 'spice', icon: '🌶️' }, { bn: 'রসুন', en: 'Garlic', cat: 'spice', icon: '🧄' },
  { bn: 'আদা', en: 'Ginger', cat: 'spice', icon: '🫚' }, { bn: 'হলুদ', en: 'Turmeric', cat: 'spice', icon: '🟡' },
];

const HERO_SLIDES = ['images/hero/01-open-rice-field-sky.jpg', 'images/hero/02-mustard-field-winter.jpg', 'images/hero/03-palm-trees-wide-field.jpg', 'images/hero/04-tea-garden-hills.jpg', 'images/hero/05-sunflower-field.jpg', 'images/hero/06-wheat-field.jpg', 'images/hero/07-vegetable-field-rows.jpg', 'images/hero/08-river-char-landscape.jpg', 'images/hero/09-mango-orchard-wide.jpg', 'images/hero/10-cabbage-field-wide.jpg', 'images/hero/11-golden-paddy-horizon.jpg', 'images/hero/12-green-field-cloud-sky.jpg'];
const FIELDS = [
  { key: 'N', min: 0, max: 140, step: 1, example: 90 }, { key: 'P', min: 5, max: 145, step: 1, example: 42 },
  { key: 'K', min: 5, max: 205, step: 1, example: 43 }, { key: 'temperature', min: 8.83, max: 43.68, step: 0.1, example: 20.9 },
  { key: 'humidity', min: 14.26, max: 99.98, step: 0.1, example: 82 }, { key: 'ph', min: 3.5, max: 9.94, step: 0.1, example: 6.5 },
  { key: 'rainfall', min: 20.21, max: 298.56, step: 0.1, example: 202.9 },
];

function seasonCode(): SeasonCode {
  const m = new Date().getMonth() + 1;
  if (m >= 11 || m <= 3) return 'rabi';
  if (m >= 4 && m <= 6) return 'kharif1';
  return 'kharif2';
}
function seasonOf(lang: Lang) { return T[lang][seasonCode()]; }
function fmtNum(v: number | string, lang: Lang) {
  const s = String(v);
  return lang === 'en' ? s : s.replace(/[0-9]/g, (d) => '০১২৩৪৫৬৭৮৯'[Number(d)]);
}
function fieldLabels(lang: Lang) {
  const t = T[lang];
  return [t.nitrogen, t.phosphorus, t.potassium, t.temperature, t.humidity, t.soilPhW2, t.rainfall];
}
function Logo() {
  return (
    <svg className="logo" viewBox="0 0 64 64" aria-hidden="true">
      <circle className="logo-sun" cx="46" cy="16" r="7" />
      <path className="logo-leaf" d="M32 42 C32 28 24 20 12 18 C14 32 22 40 32 42Z" />
      <path className="logo-leaf2" d="M32 42 C32 26 40 17 52 15 C50 30 42 39 32 42Z" />
      <path className="logo-stem" d="M32 54 V40" />
      <path className="logo-field" d="M8 54 C20 48 44 48 56 54" />
      <path className="logo-field2" d="M14 59 C24 55 40 55 50 59" />
    </svg>
  );
}

function loadJSON<T>(key: string, fallback: T): T { try { const v = localStorage.getItem(key); return v ? JSON.parse(v) as T : fallback; } catch { return fallback; } }
function saveJSON(key: string, value: unknown) { try { localStorage.setItem(key, JSON.stringify(value)); } catch { } }
async function copyText(text: string): Promise<boolean> {
  try { await navigator.clipboard.writeText(text); return true; } catch {
    const ta = document.createElement('textarea'); ta.value = text; ta.style.position = 'fixed'; ta.style.opacity = '0';
    document.body.appendChild(ta); ta.select(); let ok = false;
    try { ok = document.execCommand('copy'); } catch { ok = false; }
    ta.remove(); return ok;
  }
}
function downloadText(filename: string, text: string, type = 'text/plain;charset=utf-8') {
  const url = URL.createObjectURL(new Blob([text], { type }));
  const a = document.createElement('a'); a.href = url; a.download = filename; a.click();
  setTimeout(() => URL.revokeObjectURL(url), 4000);
}
function printDocument(title: string, lines: string[]) {
  const esc = (x: string) => x.replace(/&/g, '&amp;').replace(/</g, '&lt;');
  const html = `<!doctype html><html><head><meta charset="utf-8"><title>${esc(title)}</title><style>body{font-family:system-ui,sans-serif;padding:40px;line-height:1.7;color:#14301f}h1{font-size:24px}li{margin:4px 0}</style></head><body><h1>${esc(title)}</h1><ul>${lines.map((l) => `<li>${esc(l)}</li>`).join('')}</ul></body></html>`;
  const w = window.open('', '_blank');
  if (w) { w.document.write(html); w.document.close(); w.focus(); setTimeout(() => w.print(), 350); }
  else downloadText('agrobangla-print.html', html, 'text/html;charset=utf-8');
}
interface MlPreset { temp: number; humidity: number; districtEn: string; nonce: number; }
interface Weather { temp: number; humidity: number; rain: number; days: { date: string; max: number; min: number; rain: number }[]; fetched: string; }

function initialsOf(name: string, lang: Lang) {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (!parts.length) return lang === 'bn' ? 'কৃ' : 'AG';
  return parts.slice(0, 2).map((w) => [...w][0]).join('').toUpperCase();
}

export default function App() {
  const savedSettings = loadJSON('ab-settings', null) as { lang?: Lang; light?: boolean; large?: boolean; lowData?: boolean } | null;
  const [lang, setLang] = useState<Lang>(() => savedSettings?.lang || (localStorage.getItem('ab-lang') as Lang) || 'bn');
  const [light, setLight] = useState(savedSettings?.light ?? true); const [large, setLarge] = useState(savedSettings?.large ?? false); const [lowData, setLowData] = useState(savedSettings?.lowData ?? false);
  const [favDistricts, setFavDistricts] = useState<string[]>(() => loadJSON('ab-fav-districts', []));
  const [refreshTick, setRefreshTick] = useState(0); const [slidePaused, setSlidePaused] = useState(false);
  const [selectedCrop, setSelectedCrop] = useState(0); const [mlPreset, setMlPreset] = useState<MlPreset | null>(null);
  const [settingsOpen, setSettingsOpen] = useState(false); const [avatarOpen, setAvatarOpen] = useState(false);
  const [authEmail, setAuthEmail] = useState<string | null>(null);
  const [loginOpen, setLoginOpen] = useState(false);
  const [showTop, setShowTop] = useState(false);
  useEffect(() => { const onScroll = () => setShowTop(scrollY > 600); addEventListener('scroll', onScroll, { passive: true }); onScroll(); return () => removeEventListener('scroll', onScroll); }, []);
  useEffect(() => {
    const check = () => currentUserEmail().then(setAuthEmail).catch(() => setAuthEmail(null));
    check();
    addEventListener('ab-auth-updated', check);
    const sub = supabase?.auth.onAuthStateChange(() => check());
    return () => { removeEventListener('ab-auth-updated', check); sub?.data.subscription.unsubscribe(); };
  }, []);
  const [navProfile, setNavProfile] = useState(() => loadJSON('ab-profile', { name: '', photo: '' }) as { name?: string; photo?: string });
  useEffect(() => { const upd = () => setNavProfile(loadJSON('ab-profile', { name: '', photo: '' })); addEventListener('ab-profile-updated', upd); addEventListener('storage', upd); return () => { removeEventListener('ab-profile-updated', upd); removeEventListener('storage', upd); }; }, []);
  const [popupCrop, setPopupCrop] = useState<number | null>(null);
  const [page, setPage] = useState<Page>(pageFromHash);
  const [district, setDistrict] = useState(() => { const saved = loadJSON('ab-district', 'Mymensingh'); const i = DISTRICTS.findIndex((d) => d.en === saved); return i >= 0 ? i : Math.max(0, DISTRICTS.findIndex((d) => d.en === 'Mymensingh')); });
  const [homeSaved] = useState(() => loadJSON('ab-home-district', null) as { en: string; mode: 'auto' | 'manual' } | null);
  const [homeDistrict, setHomeDistrict] = useState(() => { const i = homeSaved ? DISTRICTS.findIndex((d) => d.en === homeSaved.en) : -1; return i >= 0 ? i : Math.max(0, DISTRICTS.findIndex((d) => d.en === 'Mymensingh')); });
  const [homeManual, setHomeManual] = useState(homeSaved?.mode === 'manual');
  const [districtPopup, setDistrictPopup] = useState(false); const [popupQuery, setPopupQuery] = useState('');
  const [weather, setWeather] = useState<Weather | null>(null);
  const [weatherErr, setWeatherErr] = useState(false); const [slide, setSlide] = useState(0);
  const [mountedSlides, setMountedSlides] = useState<Set<number>>(() => new Set([0, 1]));
  const [geo, setGeo] = useState<{lat:number;lon:number}|null>(null); const [geoMsg, setGeoMsg] = useState(''); const [locating, setLocating] = useState(false);
  const t = T[lang];
  const reduced = useMemo(() => matchMedia('(prefers-reduced-motion: reduce)').matches, []);
  useEffect(() => { localStorage.setItem('ab-lang', lang); saveJSON('ab-settings', { lang, light, large, lowData }); document.documentElement.lang = lang; }, [lang, light, large, lowData]);
  useEffect(() => { saveJSON('ab-district', DISTRICTS[district].en); }, [district]);
  useEffect(() => { saveJSON('ab-fav-districts', favDistricts); }, [favDistricts]);
  useEffect(() => {
    if (!settingsOpen) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') setSettingsOpen(false); };
    addEventListener('keydown', onKey); return () => removeEventListener('keydown', onKey);
  }, [settingsOpen]);
  useEffect(() => {
    if (!districtPopup) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') setDistrictPopup(false); };
    addEventListener('keydown', onKey); return () => removeEventListener('keydown', onKey);
  }, [districtPopup]);
  useEffect(() => {
    if (popupCrop === null) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') setPopupCrop(null); };
    addEventListener('keydown', onKey); return () => removeEventListener('keydown', onKey);
  }, [popupCrop]);
  const toggleFavDistrict = (en: string) => setFavDistricts((f) => (f.includes(en) ? f.filter((x) => x !== en) : [...f, en]));
  useEffect(() => {
    const onHash = () => setPage(pageFromHash());
    addEventListener('hashchange', onHash); return () => removeEventListener('hashchange', onHash);
  }, []);
  const go = (p: Page) => { location.hash = `/${p}`; setPage(p); setSettingsOpen(false); setAvatarOpen(false); scrollTo({ top: 0 }); track(`page:${p}`); pushRecent(p, p); };
  useEffect(() => { flushQueue().catch(() => {}); const on = () => flushQueue().catch(() => {}); addEventListener('online', on); return () => removeEventListener('online', on); }, []);
  useEffect(() => { const names: Record<string, string> = { home: t.home, ml: t.ml, training: t.training, planner: t.planner, market: t.market, more: t.more, profile: lang === 'bn' ? 'আমার প্রোফাইল' : 'My Profile', business: lang === 'bn' ? 'ব্যবসার জন্য' : 'For business', community: lang === 'bn' ? 'কৃষক সমাজ' : 'Farmer community', tools: lang === 'bn' ? 'স্মার্ট চাষের সরঞ্জাম' : 'Smart farming tools', admin: 'Admin', notfound: '404' }; document.title = page === 'home' ? 'AgroBangla — ' + t.tagline : `${names[page] || ''} · AgroBangla`; }, [page, lang]);
  const goPlannerCrop = (i: number) => { setSelectedCrop(i); go('planner'); };
  const goMlWithWeather = (w: Weather, districtEn: string) => { setMlPreset({ temp: w.temp, humidity: w.humidity, districtEn, nonce: Date.now() }); go('ml'); };
  useEffect(() => {
    if (lowData || reduced || slidePaused) return;
    const id = setInterval(() => setSlide((s) => (s + 1) % slides.length), 5500);
    return () => clearInterval(id);
  }, [lowData, reduced, slidePaused]);
  useEffect(() => {
    if (lowData) return;
    const next = (slide + 1) % HERO_SLIDES.length;
    setMountedSlides((m) => { const keep = new Set([slide, next, (slide + HERO_SLIDES.length - 1) % HERO_SLIDES.length]); return keep.size === m.size && [...keep].every((x) => m.has(x)) ? m : keep; });
    const img = new Image(); img.src = HERO_SLIDES[next]; img.decode?.().catch(() => {});
  }, [slide, lowData]);
  useEffect(() => {
    if (lowData) return;
    let alive = true; setWeatherErr(false); setWeather(null);
    const d = geo ?? DISTRICTS[homeDistrict];
    const url = `https://api.open-meteo.com/v1/forecast?latitude=${d.lat}&longitude=${d.lon}&current=temperature_2m,relative_humidity_2m,precipitation&daily=temperature_2m_max,temperature_2m_min,precipitation_sum&timezone=Asia%2FDhaka&forecast_days=5`;
    fetch(url).then((r) => { if (!r.ok) throw new Error('bad'); return r.json(); }).then((j) => {
      if (!alive) return;
      setWeather({ temp: j.current.temperature_2m, humidity: j.current.relative_humidity_2m, rain: j.current.precipitation,
        days: j.daily.time.map((date: string, i: number) => ({ date, max: j.daily.temperature_2m_max[i], min: j.daily.temperature_2m_min[i], rain: j.daily.precipitation_sum[i] })),
        fetched: new Date().toLocaleTimeString(lang === 'bn' ? 'bn-BD' : 'en-GB') });
    }).catch(() => { if (alive) setWeatherErr(true); });
    return () => { alive = false; };
  }, [homeDistrict, geo, lowData, lang, refreshTick]);
  useEffect(() => {
    const els = document.querySelectorAll('.reveal:not(.shown)');
    const io = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { e.target.classList.add('shown'); io.unobserve(e.target); } }), { threshold: 0.08, rootMargin: '0px 0px -6% 0px' });
    els.forEach((el) => io.observe(el)); return () => io.disconnect();
  }, [page, lang, lowData]);
  const useMyLocation = () => {
    if (!navigator.geolocation) { setGeoMsg(t.locationAsk); return; }
    setLocating(true); setGeoMsg('');
    navigator.geolocation.getCurrentPosition((pos) => {
      const { latitude: lat, longitude: lon } = pos.coords;
      let best = 0, bd = 1e9;
      DISTRICTS.forEach((d, i) => { const dd = (d.lat-lat)**2 + (d.lon-lon)**2; if (dd < bd) { bd = dd; best = i; } });
      setHomeDistrict(best); setHomeManual(false); saveJSON('ab-home-district', { en: DISTRICTS[best].en, mode: 'auto' });
      setGeo({ lat, lon }); setLocating(false); setGeoMsg(t.locationOn); setDistrictPopup(false);
    }, () => { setLocating(false); setGeo(null); setGeoMsg(t.locationAsk); }, { timeout: 8000 });
  };
  const chooseHomeDistrict = (i: number) => {
    setHomeDistrict(i); setHomeManual(true); setGeo(null); setGeoMsg('');
    saveJSON('ab-home-district', { en: DISTRICTS[i].en, mode: 'manual' }); setDistrictPopup(false);
  };
  const autoTried = useRef(false);
  useEffect(() => {
    if (autoTried.current || homeManual) return; autoTried.current = true; useMyLocation();
  }, []);
  const shortNav: Record<string, string> = lang === 'bn' ? { home: 'হোম', ml: 'ফসল', training: 'ট্রেনিং', planner: 'পরিকল্পনা', market: 'বাজার', more: 'আরো' } : { home: 'Home', ml: 'Crop', training: 'Training', planner: 'Planner', market: 'Market', more: 'More' };
  const navItems: [Page, string][] = [['home', t.home], ['ml', t.ml], ['training', t.training], ['planner', t.planner], ['market', t.market], ['more', t.more], ['profile', lang === 'bn' ? 'আমার প্রোফাইল' : 'My Profile']];
  const slides = HERO_SLIDES;
  const seasonCrops = GUIDE.filter((g) => g.seasons.includes(seasonCode()));
  const dName = lang === 'bn' ? DISTRICTS[homeDistrict].bn : DISTRICTS[homeDistrict].en;
  return (
    <><ModalGuard /><div className={`app ${light ? 'light' : 'dark'} ${large ? 'large' : ''} ${lowData ? 'lowdata' : ''}`}>
      <a className="skip-link" href="#main-content" onClick={(e) => { e.preventDefault(); document.getElementById('main-content')?.focus(); }}>{t.skip}</a>
      <header className="nav">
        <button className="brand" onClick={() => go('home')} aria-label={t.brand}>
          <Logo /><span className="brand-text"><strong>{t.brand}</strong><small>{t.tagline}</small></span>
        </button>
        <nav className="navlinks" aria-label={t.brand}>{navItems.filter(([p]) => p !== 'profile').map(([p, label]) => <button key={p} className={page === p ? 'active' : ''} aria-current={page === p ? 'page' : undefined} onClick={() => go(p)}>{label}</button>)}</nav>
        <div className="settings-wrap">
          <GlobalSearch lang={lang} go={(p) => go(p as Page)} crops={[...GUIDE.map((g, i) => ({ ...g, page: 'planner', cropIndex: i })), ...Object.values(CROP_NAMES).filter((c) => !GUIDE.some((g) => g.en === c.en)).map((c) => ({ ...c, page: 'ml' }))]} openCrop={goPlannerCrop} />
          <NotificationBell lang={lang} go={(p) => go(p as Page)} weatherWarn={weather && (weather.days.some((d) => d.rain >= 20) || weather.days.some((d) => d.max >= 38)) ? (lang === 'bn' ? 'আবহাওয়া সতর্কতা: আগামী দিনে ভারী বৃষ্টি বা তীব্র গরম হতে পারে।' : 'Weather warning: heavy rain or extreme heat possible in coming days.') : null} />
          {authEmail
            ? <span className="avatar-wrap"><button className={`nav-avatar${page === 'profile' ? ' active' : ''}`} onClick={() => setAvatarOpen(!avatarOpen)} aria-haspopup="menu" aria-expanded={avatarOpen} aria-label={lang === 'bn' ? 'আমার প্রোফাইল' : 'My Profile'} title={authEmail}>{navProfile.photo ? <img loading="lazy" decoding="async" src={navProfile.photo} alt="" /> : <span>{initialsOf(navProfile.name || authEmail, lang)}</span>}</button>
              {avatarOpen && <span className="avatar-menu" role="menu"><p>{authEmail}</p>
                <button role="menuitem" onClick={() => go('profile')}>👤 {lang === 'bn' ? 'আমার প্রোফাইল' : 'My Profile'}</button>
                <button role="menuitem" onClick={() => { setAvatarOpen(false); setSettingsOpen(true); }}>⚙️ {t.settings}</button>
                <button role="menuitem" className="logout-item" onClick={async () => { if (!confirm(lang === 'bn' ? 'লগআউট করবেন?' : 'Log out?')) return; await signOut(); setAuthEmail(null); setAvatarOpen(false); go('home'); }}>🚪 {lang === 'bn' ? 'লগআউট' : 'Logout'}</button>
              </span>}</span>
            : <button className="nav-login-btn" onClick={() => setLoginOpen(true)} aria-haspopup="dialog">🔐 {lang === 'bn' ? 'লগইন' : 'Login'}</button>}
          <button className="settings-btn gear-only" onClick={() => setSettingsOpen(!settingsOpen)} aria-expanded={settingsOpen} aria-haspopup="true" aria-label={t.settings} title={t.settings}>⚙</button>
          {settingsOpen && (
            <div className="settings-menu">
              <label>{t.language}<span className="seg">
                <button className={lang === 'bn' ? 'on' : ''} aria-pressed={lang === 'bn'} onClick={() => setLang('bn')}>{t.bangla}</button>
                <button className={lang === 'en' ? 'on' : ''} aria-pressed={lang === 'en'} onClick={() => setLang('en')}>{t.english}</button></span></label>
              <label>{t.theme}<span className="seg">
                <button className={light ? 'on' : ''} aria-pressed={light} onClick={() => setLight(true)}>☀️ {t.lightMode}</button>
                <button className={!light ? 'on' : ''} aria-pressed={!light} onClick={() => setLight(false)}>🌙 {t.darkMode}</button></span></label>
              <label className="check"><input type="checkbox" checked={large} onChange={(e) => setLarge(e.target.checked)} /> {t.large}</label>
              <label className="check"><input type="checkbox" checked={lowData} onChange={(e) => setLowData(e.target.checked)} /> {t.lowData}</label>
              <SettingsExtras lang={lang} /><IntlSettings lang={lang} /><small className="settings-note">{t.settingsSaved}</small>
              <button className="ghost dark small-btn" onClick={() => { setLang('bn'); setLight(true); setLarge(false); setLowData(false); }}>{t.resetSettings}</button>
            </div>)}
        </div>
      </header>
      <OfflineBanner lang={lang} /><main id="main-content" tabIndex={-1} key={page} className="page-enter">
        {page !== 'home' && page !== 'notfound' && (
          <nav className="breadcrumb" aria-label="breadcrumb">
            <button onClick={() => go('home')}>{t.home}</button><span aria-hidden="true">›</span>
            <span aria-current="page">{{ ml: t.ml, training: t.training, planner: t.planner, market: t.market, more: t.more, profile: lang === 'bn' ? 'আমার প্রোফাইল' : 'My Profile', business: lang === 'bn' ? 'ব্যবসার জন্য' : 'For business', community: lang === 'bn' ? 'কৃষক সমাজ' : 'Farmer community', tools: lang === 'bn' ? 'স্মার্ট চাষের সরঞ্জাম' : 'Smart farming tools', admin: 'Admin' }[page]}</span>
          </nav>)}
        {page === 'home' && (<>
          <section className="hero">
            {!lowData && slides.map((src, i) => mountedSlides.has(i) ? <img key={src} src={src} alt="" decoding="async" fetchPriority={i === slide ? 'high' : 'low'} className={`hero-img ${i === slide ? 'show' : ''}`} /> : null)}
            {lowData && <img src={slides[0]} alt="" className="hero-img show still" decoding="async" fetchPriority="high" />}
            <div className="hero-shade" />
            <div className="hero-inner">
              <div className="hero-content">
                <span className="kicker stage s1">🌱 {t.heroKicker}</span>
                <TypewriterTitle lang={lang} lowData={lowData} /><p className="hero-sub stage s3">{t.heroText}</p>
                <div className="hero-actions stage s4"><button className="primary" onClick={() => go('ml')}>{t.startMl}</button>
                <button className="ghost" onClick={() => go('planner')}>{t.seePlanner}</button></div>
                {!lowData && <div className="hero-controls stage s5">
                  <button aria-label={t.prevPhoto} onClick={() => setSlide((slide + slides.length - 1) % slides.length)}>‹</button>
                  <button aria-label={slidePaused ? t.playPhotos : t.pausePhotos} aria-pressed={slidePaused} onClick={() => setSlidePaused(!slidePaused)}>{slidePaused ? '▶' : '❚❚'}</button>
                  <button aria-label={t.nextPhoto} onClick={() => setSlide((slide + 1) % slides.length)}>›</button>
                </div>}
                <div className="hero-stats stage s6">
                  <span><b>{fmtNum(64, lang)}</b>{t.statDistricts}</span>
                  <span><b>{fmtNum(22, lang)}</b>{t.statCrops}</span>
                  <span><b>{fmtNum(GUIDE.length, lang)}</b>{t.statGuide}</span>
                  <span><b>{fmtNum('2,200', lang)}</b>{t.statRecords}</span>
                </div>
              </div>
              <aside className="weather-card stage stage-r s5">
                <div className="weather-head"><h3>☀️ {t.todayWeather}</h3><span className="district-chip">📍 {dName}</span></div>
                <p className="season">{t.seasonNow}: <strong>{seasonOf(lang)}</strong></p>
                {weather ? (<div className="wgrid">
                  <span className="w-temp">{t.temp}<b>{fmtNum(weather.temp.toFixed(1), lang)}°</b></span>
                  <span className="w-hum">{t.humidity}<b>{fmtNum(weather.humidity, lang)}%</b></span>
                  <span className="w-rain">{t.rain}<b>{fmtNum(weather.rain, lang)} {lang === 'bn' ? 'মিমি' : 'mm'}</b></span></div>)
                : (lowData || weatherErr)
                  ? <p>{lowData ? t.lowDataWeather : t.weatherError}</p>
                  : (<div aria-busy="true" aria-label={locating ? t.locating : t.loading}>
                      <div className="wgrid w-skeleton" aria-hidden="true"><span className="w-temp"><i /></span><span className="w-hum"><i /></span><span className="w-rain"><i /></span></div>
                      <small className="weather-loading-note" role="status">{locating ? t.locating : t.loading}</small>
                    </div>)}
                {geoMsg && <small className="geo-msg" role="status">{geoMsg}</small>}
                <button className="primary weather-explore" onClick={() => { setPopupQuery(''); setDistrictPopup(true); }} aria-haspopup="dialog">{t.exploreMoreDistricts} →</button>
              </aside>
            </div>
          </section>
          <section className="section services"><div className="reveal"><h2>{t.summaryTitle}</h2><p className="lead">{t.summaryText}</p></div>
            <div className="cards">
              {([['ml', '🌾', 'chip-green', t.cardMl, t.cardMlText, 'images/soil-hands.jpg'], ['planner', '🗓️', 'chip-gold', t.cardPlanner, t.cardPlannerText, 'images/hero-mustard.jpg'], ['market', '🧺', 'chip-orange', t.cardMarket, t.cardMarketText, 'images/market.jpg'], ['more', '🗺️', 'chip-sky', t.cardMore, t.cardMoreText, 'images/hero-farmers.jpg'], ['community', '👨‍🌾', 'chip-green', lang === 'bn' ? 'কৃষক সমাজ' : 'Farmer community', lang === 'bn' ? 'প্রশ্ন, উত্তর, বিশেষজ্ঞ পরামর্শ ও সফলতার গল্প।' : 'Questions, answers, expert advice and success stories.', 'images/hero-harvest.jpg'], ['tools', '🛠️', 'chip-gold', lang === 'bn' ? 'স্মার্ট চাষের সরঞ্জাম' : 'Smart farming tools', lang === 'bn' ? 'মাটির স্কোর, সারের সময়সূচি ও ৭ দিনের আবহাওয়া।' : 'Soil score, fertilizer schedule and 7-day weather.', 'images/hero-planting.jpg']] as [Page, string, string, string, string, string][]).map(([p, icon, chip, title, text, img], i) => (
                <button key={p} className="card service-card reveal" style={{ '--d': `${i * 140}ms` } as React.CSSProperties} onClick={() => go(p)}>
                  {!lowData && <span className="card-photo"><img src={img} alt="" loading="lazy" decoding="async" /><span className={`card-icon ${chip}`}>{icon}</span></span>}
                  {lowData && <span className={`card-icon ${chip}`}>{icon}</span>}
                  <strong>{title}</strong><span>{text}</span></button>))}
            </div></section>
          <section className="section band reveal">
            <div className="section-head"><div><h2>{t.seasonCrops}</h2><p className="lead">{t.seasonCropsText} · {seasonOf(lang)}</p></div>
            <button className="ghost dark" onClick={() => go('planner')}>{t.viewAll}</button></div>
            <p className="tap-hint">👆 {t.tapCrop}</p>
            <SeasonMarquee lang={lang} crops={seasonCrops} lowData={lowData} onOpen={setPopupCrop} />
          </section>
          <section className="section reveal">
            <div className="teaser">
              <div><h2>{t.districtTeaser}</h2><p className="lead">{t.districtTeaserText}</p>
              <button className="primary" onClick={() => go('more')}>{t.openExplorer}</button></div>
              {!lowData && <img src="images/hero-seedlings.jpg" alt="" className="teaser-img" loading="lazy" decoding="async" />}
            </div>
          </section>
          <ReminderSection lang={lang} />
          <FarmerTools lang={lang} districtIndex={homeDistrict} />
          <TrustSection lang={lang} go={(p) => go(p as Page)} />
        </>)}
        {page === 'ml' && <><MlPage lang={lang} lowData={lowData} district={homeDistrict} preset={mlPreset} /><MlActionPlan lang={lang} /><ScenarioCompare lang={lang} /><MlTrustPanel lang={lang} /></>}
        {page === 'training' && <TrainingPage lang={lang} lowData={lowData} heading={<PageHeading text={t.trainingTitle} lang={lang} lowData={lowData} />} />}
        {page === 'planner' && <PlannerPage lang={lang} lowData={lowData} sel={selectedCrop} setSel={setSelectedCrop} />}
        {page === 'market' && (<><MarketPage lang={lang} lowData={lowData} /><PriceTrendCard lang={lang} /><section className="section"><MarketplaceSection lang={lang} /></section></>)}
        {page === 'profile' && (<><ProfilePage lang={lang} onOpenLogin={() => setLoginOpen(true)} /><ActivityAndNext lang={lang} go={(p) => go(p as Page)} /><ProfileBadgesCard lang={lang} /><DataSection lang={lang} go={(p) => go(p as Page)} /></>)}
        {page === 'community' && <React.Suspense fallback={<section className="section page"><p className="lead">{t.loading}</p></section>}><CommunityPage lang={lang} /></React.Suspense>}
        {page === 'tools' && <React.Suspense fallback={<section className="section page"><p className="lead">{t.loading}</p></section>}><ToolsPage lang={lang} districtIndex={homeDistrict} /></React.Suspense>}
        {page === 'business' && <BusinessPage lang={lang} />}
        {page === 'admin' && <AdminPage lang={lang} />}
{page === 'notfound' && (
          <section className="section page notfound">
            <p className="notfound-code" aria-hidden="true">404</p>
            <h2>{lang === 'bn' ? 'পাতাটি পাওয়া যায়নি' : 'Page not found'}</h2>
            <p className="lead">{lang === 'bn' ? 'ঠিকানাটি যাচাই করুন, অথবা হোম থেকে আবার শুরু করুন।' : 'Check the address, or start again from home.'}</p>
            <div className="row action-row">
              <button className="primary" onClick={() => go('home')}>{t.home}</button>
              <button className="ghost dark" onClick={() => go('ml')}>{t.ml}</button>
            </div>
          </section>)}
        {page === 'more' && <MorePage lang={lang} district={district} setDistrict={setDistrict} lowData={lowData} go={go} favDistricts={favDistricts} toggleFavDistrict={toggleFavDistrict} goPlannerCrop={goPlannerCrop} goMlWithWeather={goMlWithWeather} />}
      </main>
      {showTop && <button className="back-top" onClick={() => scrollTo({ top: 0, behavior: reduced ? 'auto' : 'smooth' })} aria-label={lang === 'bn' ? 'উপরে যান' : 'Back to top'} title={lang === 'bn' ? 'উপরে যান' : 'Back to top'}>↑</button>}
      <footer className="site-footer">
        <div className="footer-grid">
          <div className="footer-brand">
            <span className="footer-logo"><Logo /><span className="brand-text"><strong>{t.brand}</strong><small>{t.tagline}</small></span></span>
            <p>{t.footerAbout}</p>
          </div>
          <nav className="footer-col" aria-label={t.quickLinks}><h4>{t.quickLinks}</h4>
            {navItems.map(([pg, label]) => <button key={pg} className="footer-link" onClick={() => go(pg)}>{label}</button>)}
          </nav>
          <nav className="footer-col" aria-label={t.services}><h4>{t.services}</h4>
            <button className="footer-link" onClick={() => go('ml')}>{t.cardMl}</button>
            <button className="footer-link" onClick={() => go('planner')}>{t.cardPlanner}</button>
            <button className="footer-link" onClick={() => go('market')}>{t.cardMarket}</button>
            <button className="footer-link" onClick={() => go('more')}>{t.cardMore}</button>
            <button className="footer-link" onClick={() => go('community')}>{lang === 'bn' ? 'কৃষক সমাজ' : 'Farmer community'}</button>
            <button className="footer-link" onClick={() => go('tools')}>{lang === 'bn' ? 'স্মার্ট চাষের সরঞ্জাম' : 'Smart farming tools'}</button>
            <button className="footer-link" onClick={() => go('business')}>{lang === 'bn' ? 'ব্যবসার জন্য' : 'For business'}</button>
            <button className="footer-link" onClick={() => go('business')}>{lang === 'bn' ? 'গোপনীয়তা ও শর্ত' : 'Privacy and terms'}</button>
          </nav>
          <div className="footer-col"><h4>{t.dataSources}</h4>
            <a className="footer-link" href="https://open-meteo.com/" target="_blank" rel="noreferrer">Open-Meteo — {t.todayWeather}</a>
            <a className="footer-link" href="https://market.dam.gov.bd/" target="_blank" rel="noreferrer">{t.dam}</a>
            <a className="footer-link" href="https://tcb.gov.bd/pages/daily-rmps" target="_blank" rel="noreferrer">{t.tcb}</a>
            <a className="footer-link" href="https://badc.gov.bd/" target="_blank" rel="noreferrer">{t.badc}</a>
          </div>
        </div>
        <div className="footer-bottom">
          <span>© {fmtNum(new Date().getFullYear(), lang)} {t.brand} · {t.rights}</span>
          <span>{t.footerNote} · v15.0.0</span>
        </div>
      </footer>
      {popupCrop !== null && (() => { const g = GUIDE[popupCrop]; const nut = NUTRITION[g.en]; return (
        <div className="modal-backdrop" onClick={() => setPopupCrop(null)}>
          <div className="crop-modal" role="dialog" aria-modal="true" aria-label={lang === 'bn' ? g.bn : g.en} onClick={(e) => e.stopPropagation()}>
            <button className="modal-close" aria-label={t.close} onClick={() => setPopupCrop(null)}>✕</button>
            <div className="modal-visual">
              {!lowData && CROP_PHOTOS[g.en] ? (
                <div className="modal-photos">
                  <figure><img src={`images/crops/${CROP_PHOTOS[g.en]}.jpg`} alt={lang === 'bn' ? g.bn : g.en} loading="lazy" decoding="async" /><figcaption>{t.wholePhoto}</figcaption></figure>
                  {CROP_CUT.has(CROP_PHOTOS[g.en]) && <figure><img src={`images/crops/${CROP_PHOTOS[g.en]}-cut.jpg`} alt="" loading="lazy" decoding="async" /><figcaption>{t.cutPhoto}</figcaption></figure>}
                </div>) : <span className="modal-icon">{g.icon}</span>}
              <div className="modal-chips">{(lang === 'bn' ? nut?.nBn : nut?.nEn)?.map((n, i) => (
                <span key={n} className="nut-chip" style={{ animationDelay: `${150 + i * 140}ms` }}>➜ {n}</span>))}</div>
            </div>
            <div className="modal-body">
              <h3>{lang === 'bn' ? g.bn : g.en}</h3>
              <p className="modal-meta">{t.seasonInfo}: {g.seasons.map((c) => t[c]).join(' · ')}<br />{t.sowingInfo}: {lang === 'bn' ? g.sowBn : g.sowEn} · {lang === 'bn' ? g.soilBn : g.soilEn}</p>
              <h4>🥗 {t.nutrition} — {t.contains}</h4>
              <ul className="modal-list">{(lang === 'bn' ? nut?.nBn : nut?.nEn)?.map((n) => <li key={n}>{n}</li>)}</ul>
              <h4>💚 {t.benefits}</h4>
              <ul className="modal-list benefits">{(lang === 'bn' ? nut?.bBn : nut?.bEn)?.map((b) => <li key={b}>{b}</li>)}</ul>
              <p className="modal-note">{lang === 'bn' ? g.noteBn : g.noteEn}</p>
              <div className="row action-row">
                <button className="primary" onClick={() => { setPopupCrop(null); goPlannerCrop(popupCrop); }}>{t.openPlannerDetail}</button>
                <button className="ghost dark" onClick={() => setPopupCrop(null)}>{t.close}</button>
              </div>
            </div>
          </div>
        </div>); })()}
      {districtPopup && (
        <div className="modal-backdrop" onClick={() => setDistrictPopup(false)}>
          <div className="district-modal" role="dialog" aria-modal="true" aria-label={t.chooseYourDistrict} onClick={(e) => e.stopPropagation()}>
            <button className="modal-close" aria-label={t.close} onClick={() => setDistrictPopup(false)}>✕</button>
            <h3>🗺️ {t.chooseYourDistrict}</h3>
            <button className="primary district-my-loc" onClick={useMyLocation} disabled={locating}>📍 {locating ? t.locating : t.myLocation}</button>
            {geoMsg && <small className="geo-msg" role="status">{geoMsg}</small>}
            <input className="search district-popup-search" type="search" autoFocus aria-label={t.searchDistrict} placeholder={t.searchDistrict}
              value={popupQuery} onChange={(e) => setPopupQuery(e.target.value)} />
            <div className="district-popup-grid">
              {DISTRICTS.map((d, i) => ({ d, i })).filter(({ d }) => d.bn.includes(popupQuery) || d.en.toLowerCase().includes(popupQuery.toLowerCase()))
                .map(({ d, i }, k) => (
                  <button key={d.en} style={{ animationDelay: `${Math.min(k * 16, 380)}ms` }} className={`district-chip ${i === homeDistrict ? 'selected' : ''}`} aria-pressed={i === homeDistrict}
                    onClick={() => chooseHomeDistrict(i)}>{lang === 'bn' ? d.bn : d.en}</button>))}
            </div>
          </div>
        </div>)}
      <ToastHost /><ShortcutsAndQuick lang={lang} go={(p) => go(p as Page)} />
      <AuthModal lang={lang} open={loginOpen} onClose={() => setLoginOpen(false)} onAuthed={(email, name) => { setAuthEmail(email); if (name && !navProfile.name) { const prof = { ...loadJSON('ab-profile', {}), name }; saveJSON('ab-profile', prof); dispatchEvent(new Event('ab-profile-updated')); } go('profile'); }} />
      <nav className="bottomnav" aria-label={t.brand}>{navItems.map(([p, label]) => p === 'profile'
          ? authEmail
            ? <button key={p} className={page === p ? 'active bottom-avatar-btn' : 'bottom-avatar-btn'} aria-current={page === p ? 'page' : undefined} aria-label={label} title={label} onClick={() => go(p)}><span className="bottom-avatar">{navProfile.photo ? <img loading="lazy" decoding="async" src={navProfile.photo} alt="" /> : initialsOf(navProfile.name || authEmail, lang)}</span></button>
            : <button key={p} className="bottom-login-btn" aria-haspopup="dialog" onClick={() => setLoginOpen(true)}>🔐 {lang === 'bn' ? 'লগইন' : 'Login'}</button>
          : <button key={p} className={page === p ? 'active' : ''} aria-current={page === p ? 'page' : undefined} aria-label={label} title={label} onClick={() => go(p)}>{shortNav[p] || label}</button>)}</nav>
    </div></>
  );
}


function graphemeList(str: string, lang: Lang) {
  const Seg = (Intl as unknown as { Segmenter?: new (l: string, o: object) => { segment: (x: string) => Iterable<{ segment: string }> } }).Segmenter;
  return Seg ? [...new Seg(lang === 'bn' ? 'bn' : 'en', { granularity: 'grapheme' }).segment(str)].map((x) => x.segment) : [...str];
}

function PageHeading({ text, lang, lowData, level = 2, prefix = '' }: { text: string; lang: Lang; lowData: boolean; level?: 2 | 3; prefix?: string }) {
  const reduced = useMemo(() => matchMedia('(prefers-reduced-motion: reduce)').matches, []);
  const still = lowData || reduced;
  const parts = useMemo(() => graphemeList(text, lang), [text, lang]);
  const [count, setCount] = useState(() => (still ? parts.length : 0));
  useEffect(() => {
    if (still) { setCount(parts.length); return; }
    let alive = true, timer = 0, c = 0;
    setCount(0);
    const step = () => {
      if (!alive) return;
      c += 1; setCount(c);
      if (c < parts.length) timer = window.setTimeout(step, parts[c - 1] === ' ' ? 34 : (lang === 'bn' ? 54 : 38) + ((c * 29) % 19));
    };
    timer = window.setTimeout(step, 260);
    return () => { alive = false; clearTimeout(timer); };
  }, [parts, still, lang]);
  const done = count >= parts.length;
  const inner = (<>
    <span className="typewriter-ghost" aria-hidden="true">{prefix}{text}</span>
    <span className="typewriter-text" aria-hidden="true">
      {prefix}{parts.slice(0, count).map((g, i) => <span key={i} className="tw-g">{g}</span>)}
      {!still && !done && <span className="typewriter-caret page-caret" />}
    </span>
  </>);
  return level === 3
    ? <h3 className="typewriter page-heading" aria-label={`${prefix}${text}`}>{inner}</h3>
    : <h2 className="typewriter page-heading" aria-label={`${prefix}${text}`}>{inner}</h2>;
}

function TypewriterTitle({ lang, lowData }: { lang: Lang; lowData: boolean }) {
  const phrases = lang === 'bn'
    ? ['মাটি বুঝুন, সঠিক ফসল বাছুন', 'মৌসুম বুঝে পরিকল্পনা করুন', 'জেলার আবহাওয়া জেনে সিদ্ধান্ত নিন']
    : ['Understand soil, choose the right crop', 'Plan with the season in mind', 'Decide with your district weather'];
  const reduced = useMemo(() => matchMedia('(prefers-reduced-motion: reduce)').matches, []);
  const still = lowData || reduced;
  const graphemes = (str: string) => {
    const Seg = (Intl as unknown as { Segmenter?: new (l: string, o: object) => { segment: (x: string) => Iterable<{ segment: string }> } }).Segmenter;
    return Seg ? [...new Seg(lang === 'bn' ? 'bn' : 'en', { granularity: 'grapheme' }).segment(str)].map((x) => x.segment) : [...str];
  };
  const [phrase, setPhrase] = useState(0);
  const [count, setCount] = useState(() => (still ? graphemes(phrases[0]).length : 0));
  const [fading, setFading] = useState(false);
  useEffect(() => {
    if (still) { setPhrase(0); setCount(graphemes(phrases[0]).length); setFading(false); return; }
    let alive = true, timer = 0, p = 0, c = 0;
    setPhrase(0); setCount(0); setFading(false);
    const delayFor = (g: string, i: number) => {
      if (g === ' ') return 52;
      if (g === ',' || g === '،') return 260;
      const base = lang === 'bn' ? 96 : 60;
      return base + ((i * 37) % 31) - 15;
    };
    const type = () => {
      if (!alive) return;
      const parts = graphemes(phrases[p]);
      c += 1; setCount(c);
      if (c >= parts.length) {
        timer = window.setTimeout(() => {
          if (!alive) return;
          setFading(true);
          timer = window.setTimeout(() => {
            if (!alive) return;
            p = (p + 1) % phrases.length; c = 0;
            setPhrase(p); setCount(0); setFading(false);
            timer = window.setTimeout(type, 240);
          }, 540);
        }, 2900);
        return;
      }
      timer = window.setTimeout(type, delayFor(parts[c - 1], c));
    };
    timer = window.setTimeout(type, 620);
    return () => { alive = false; clearTimeout(timer); };
  }, [lang, still]);
  const parts = graphemes(phrases[phrase]);
  const longest = phrases.reduce((a, b) => (graphemes(b).length > graphemes(a).length ? b : a));
  return (
    <h1 className="typewriter stage s2" aria-label={phrases[0]}>
      <span className="typewriter-ghost" aria-hidden="true">{longest}</span>
      <span className={`typewriter-text${fading ? ' fading' : ''}`} aria-hidden="true">
        {parts.slice(0, count).map((g, i) => <span key={`${phrase}-${i}`} className="tw-g">{g}</span>)}
        {!still && <span className="typewriter-caret" />}
      </span>
    </h1>
  );
}

function SeasonMarquee({ lang, crops, lowData, onOpen }: { lang: Lang; crops: GuideCrop[]; lowData: boolean; onOpen: (i: number) => void }) {
  const t = T[lang];
  const reducedMotion = useMemo(() => matchMedia('(prefers-reduced-motion: reduce)').matches, []);
  const still = lowData || reducedMotion;
  const card = (g: GuideCrop, dup: boolean) => (
    <button key={`${dup ? 'dup-' : ''}${g.en}`} className="season-card" tabIndex={dup ? -1 : 0} aria-hidden={dup || undefined}
      onClick={() => onOpen(GUIDE.indexOf(g))} aria-haspopup="dialog"
      aria-label={dup ? undefined : `${lang === 'bn' ? g.bn : g.en} — ${t.tapCrop}`}>
      {!lowData && CROP_PHOTOS[g.en]
        ? <img src={`images/crops/${CROP_PHOTOS[g.en]}.jpg`} alt="" loading="lazy" decoding="async" />
        : <span className="season-card-icon">{g.icon}</span>}
      <span className="season-card-body">
        <strong>{g.icon} {lang === 'bn' ? g.bn : g.en}</strong>
        <small>{t.sowingInfo}: {lang === 'bn' ? g.sowBn : g.sowEn}</small>
        <small className="season-card-nut">🥗 {(lang === 'bn' ? NUTRITION[g.en]?.nBn : NUTRITION[g.en]?.nEn)?.slice(0, 2).join(' · ')}</small>
      </span>
    </button>
  );
  return (
    <div className={`season-marquee${still ? ' still' : ''}`} aria-label={t.seasonCrops}>
      <div className="season-track" style={{ '--marquee-duration': `${Math.max(36, crops.length * 3.2)}s` } as React.CSSProperties}>
        {crops.map((g) => card(g, false))}
        {!still && crops.map((g) => card(g, true))}
      </div>
    </div>
  );
}

function PhotoStrip({ lang, onOpen }: { lang: Lang; onOpen: (i: number) => void }) {
  const t = T[lang];
  type StripItem = { slug: string; guide: number; bn: string; en: string; seasons: SeasonCode[]; noteBn: string; noteEn: string; icon: string };
  const pool: StripItem[] = ['Mustard', 'Mango', 'Cabbage', 'Tomato', 'Bottle gourd', 'Rice', 'Cauliflower', 'Sweet pumpkin', 'Country bean', 'Carrot', 'Spinach', 'Brinjal', 'Banana']
    .map((en) => { const gi = GUIDE.findIndex((g) => g.en === en); const g = GUIDE[gi];
      return { slug: CROP_PHOTOS[en], guide: gi, bn: g.bn, en: g.en, seasons: g.seasons, noteBn: g.noteBn, noteEn: g.noteEn, icon: g.icon }; })
    .concat([{ slug: 'litchi', guide: -1, bn: 'লিচু', en: 'Litchi', seasons: ['kharif1'] as SeasonCode[], noteBn: 'গাছে ফল ধরে গ্রীষ্মে; কলম চারা লাগানো ভালো।', noteEn: 'Fruit ripens in summer; grafted saplings are best.', icon: '🍒' }]);
  const [tick, setTick] = useState(0);
  const [active, setActive] = useState<number | null>(null);
  const reducedMotion = useMemo(() => matchMedia('(prefers-reduced-motion: reduce)').matches, []);
  useEffect(() => {
    if (reducedMotion || active !== null) return;
    const id = setInterval(() => setTick((x) => x + 1), 4200);
    return () => clearInterval(id);
  }, [reducedMotion, active]);
  return (
    <div>
      <p className="tap-hint">📷 {t.photoTap}</p>
      <div className="photo-strip">
        {[0, 1, 2].map((tile) => {
          const item = pool[(tick + tile * 4) % pool.length];
          const idx = item.guide; const g = item; const slug = item.slug;
          const open = active === tile;
          return (
            <div key={tile} className="photo-tile-wrap">
              <button className="photo-tile" aria-expanded={open}
                onMouseEnter={() => setActive(tile)} onMouseLeave={() => setActive(null)}
                onFocus={() => setActive(tile)} onBlur={() => setActive(null)}
                onClick={() => setActive(open ? null : tile)}>
                <img key={slug} src={`images/plants/${slug}.jpg`} alt={lang === 'bn' ? g.bn : g.en} loading="lazy" className="photo-fade" decoding="async" />
                <span className="photo-name">{g.icon} {lang === 'bn' ? g.bn : g.en}</span>
              </button>
              {open && (
                <div className="photo-tip" role="tooltip">
                  <strong>{g.icon} {lang === 'bn' ? g.bn : g.en}</strong>
                  <span>{t.seasonInfo}: {g.seasons.map((c) => t[c]).join(' · ')}</span>
                  <span>{lang === 'bn' ? g.noteBn : g.noteEn}</span>
                  {idx >= 0 && <button className="photo-tip-btn" onMouseDown={(e) => e.preventDefault()} onClick={() => onOpen(idx)}>{t.openPlannerDetail} →</button>}
                </div>)}
            </div>); })}
      </div>
    </div>
  );
}

function ReminderSection({ lang }: { lang: Lang }) {
  const t = T[lang]; const [email, setEmail] = useState(() => loadJSON('ab-reminder-email', ''));
  const [msg, setMsg] = useState('');
  const valid = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim());
  const subject = lang === 'bn' ? 'এগ্রোবাংলা মৌসুমের স্মরণিকা' : 'AgroBangla season reminder';
  const body = lang === 'bn' ? `বর্তমান মৌসুম: ${seasonOf(lang)}। ফসল পরিকল্পনা ও বাজারদর দেখে নিন।` : `Current season: ${seasonOf(lang)}. Check the crop planner and market prices.`;
  const mailDraft = () => {
    if (!valid) { setMsg(t.emailError); return; }
    saveJSON('ab-reminder-email', email.trim()); setMsg(t.mailOpened);
    location.href = `mailto:${encodeURIComponent(email.trim())}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
  };
  const calendar = () => {
    if (!valid) { setMsg(t.emailError); return; }
    saveJSON('ab-reminder-email', email.trim());
    const d = new Date(Date.now() + 7 * 86400000);
    const stamp = d.toISOString().replace(/[-:]/g, '').split('.')[0] + 'Z';
    downloadText('agrobangla-reminder.ics', ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//AgroBangla//Reminder//EN', 'BEGIN:VEVENT', `UID:${Date.now()}@agrobangla`, `DTSTAMP:${stamp}`, `DTSTART:${stamp}`, `SUMMARY:${subject}`, `DESCRIPTION:${body}`, 'END:VEVENT', 'END:VCALENDAR'].join('\r\n'), 'text/calendar;charset=utf-8');
    setMsg(t.calendarSaved);
  };
  return (
    <section className="section reveal"><div className="teaser reminder">
      <div><h2>{t.reminderTitle}</h2><p className="lead">{t.reminderText}</p>
        <div className="reminder-form">
          <label className="sr-only" htmlFor="reminder-email">{t.emailPlaceholder}</label>
          <input id="reminder-email" className="text-input" type="email" placeholder={t.emailPlaceholder} value={email} onChange={(e) => setEmail(e.target.value)} />
          <button className="primary" onClick={mailDraft}>{t.mailDraft}</button>
          <button className="ghost dark" onClick={calendar}>{t.calendarReminder}</button>
        </div>
        <ul className="reminder-help"><li>✉️ {t.reminderHelpMail}</li><li>🗓️ {t.reminderHelpCal}</li></ul>
        {msg && <p className="status-msg" role="status">{msg}</p>}
        <small>{t.reminderNote}</small></div>
    </div></section>
  );
}

interface MlHistoryEntry { id: number; date: string; values: number[]; top: { crop: string; probability: number }[]; }
function MlPage({ lang, lowData, district, preset }: { lang: Lang; lowData: boolean; district: number; preset: MlPreset | null }) {
  const t = T[lang];
  const [values, setValues] = useState<number[]>(FIELDS.map((f) => f.example));
  const [result, setResult] = useState<CropScore[] | null>(null);
  const [blocked, setBlocked] = useState(false);
  const [msg, setMsg] = useState(''); const [presetDistrict, setPresetDistrict] = useState(district);
  const [history, setHistory] = useState<MlHistoryEntry[]>(() => loadJSON('ab-ml-history', []));
  const [showScroll, setShowScroll] = useState(true);
  const [wiFeature, setWiFeature] = useState(6); const [wiValue, setWiValue] = useState(FIELDS[6].example);
  const [showHow, setShowHow] = useState(false);
  useEffect(() => {
    const onScroll = () => setShowScroll(scrollY + innerHeight < document.documentElement.scrollHeight - 320);
    onScroll(); addEventListener('scroll', onScroll, { passive: true }); addEventListener('resize', onScroll);
    return () => { removeEventListener('scroll', onScroll); removeEventListener('resize', onScroll); };
  }, []);
  const labels = fieldLabels(lang);
  useEffect(() => { setMsg(''); }, [lang]);
  const out = values.some((v, i) => Number.isNaN(v) || v < FIELDS[i].min || v > FIELDS[i].max);
  const ph = values[5];
  const applyPreset = (temp: number, humidity: number) => {
    setValues((v) => v.map((x, i) => (i === 3 ? Math.round(temp * 10) / 10 : i === 4 ? Math.round(humidity * 10) / 10 : x)));
    setResult(null); setBlocked(false); setMsg(t.presetApplied);
  };
  useEffect(() => { if (preset) { setPresetDistrict(Math.max(0, DISTRICTS.findIndex((d) => d.en === preset.districtEn))); applyPreset(preset.temp, preset.humidity); } }, [preset?.nonce]);
  const fetchPreset = () => {
    const d = DISTRICTS[presetDistrict]; setMsg(t.loading);
    fetch(`https://api.open-meteo.com/v1/forecast?latitude=${d.lat}&longitude=${d.lon}&current=temperature_2m,relative_humidity_2m&timezone=Asia%2FDhaka`)
      .then((r) => { if (!r.ok) throw new Error('bad'); return r.json(); })
      .then((j) => applyPreset(j.current.temperature_2m, j.current.relative_humidity_2m))
      .catch(() => setMsg(t.presetError));
  };
  const fetchClimate = () => {
    const d = DISTRICTS[presetDistrict]; setMsg(t.loading);
    const months: Record<SeasonCode, number[]> = { rabi: [11, 12, 1, 2, 3], kharif1: [3, 4, 5, 6], kharif2: [6, 7, 8, 9, 10] };
    const seasonMonths = months[seasonCode()];
    fetch(`https://archive-api.open-meteo.com/v1/archive?latitude=${d.lat}&longitude=${d.lon}&start_date=2022-01-01&end_date=2024-12-31&daily=temperature_2m_mean,relative_humidity_2m_mean,precipitation_sum&timezone=Asia%2FDhaka`)
      .then((r) => { if (!r.ok) throw new Error('bad'); return r.json(); })
      .then((j) => {
        const days = (j.daily.time as string[]).map((date, i) => ({ m: +date.slice(5, 7), temp: j.daily.temperature_2m_mean[i], hum: j.daily.relative_humidity_2m_mean[i], rain: j.daily.precipitation_sum[i] }))
          .filter((x) => seasonMonths.includes(x.m) && x.temp != null && x.hum != null && x.rain != null);
        if (!days.length) throw new Error('empty');
        const avg = (k: 'temp' | 'hum' | 'rain') => days.reduce((a, x) => a + x[k], 0) / days.length;
        const monthlyRain = avg('rain') * 30.44;
        setValues((v) => v.map((x, i) => i === 3 ? Math.round(avg('temp') * 10) / 10 : i === 4 ? Math.round(avg('hum') * 10) / 10 : i === 6 ? Math.round(monthlyRain * 10) / 10 : x));
        setResult(null); setBlocked(false); setMsg(t.climateApplied);
      })
      .catch(() => setMsg(t.climateError));
  };
  const pdfReport = () => {
    if (!result) return;
    const rows = values.map((v, i) => `<tr><td>${labels[i]}</td><td>${v}</td></tr>`).join('');
    const crops = result.map((r, i) => `<tr><td>${i + 1}. ${cropName(r.crop)}</td><td>${(r.probability * 100).toFixed(1)}%</td></tr>`).join('');
    const html = `<!doctype html><html lang="${lang}"><head><meta charset="utf-8"><title>${t.brand} — ${t.result}</title>
      <style>body{font-family:system-ui,sans-serif;padding:44px;color:#14301f;line-height:1.7}h1{color:#14532d;margin-bottom:2px}h2{margin-top:26px;font-size:18px}table{border-collapse:collapse;min-width:340px}td{border:1px solid #b9d3ba;padding:7px 14px}.note{color:#4b6353;font-size:14px}@media print{body{padding:20px}}</style></head>
      <body><h1>🌾 ${t.brand} — ${t.result}</h1><p>${new Date().toISOString().slice(0, 10)} · ${t.mlTitle}</p>
      <h2>${t.alternatives}</h2><table>${crops}</table>
      <h2>${t.soilGroup} · ${t.weatherGroup}</h2><table>${rows}</table>
      <p class="note">${t.smallNote} ${t.disclaimer}</p></body></html>`;
    const w = window.open('', '_blank');
    if (w) { w.document.write(html); w.document.close(); w.focus(); setTimeout(() => w.print(), 400); setMsg(t.pdfHint); }
    else downloadText('agrobangla-report.html', html, 'text/html;charset=utf-8');
  };
  const run = () => {
    if (out) { setBlocked(true); setResult(null); return; }
    setBlocked(false);
    const top3 = predictCrops(values).filter((r) => r.probability > 0.004).slice(0, 3);
    setResult(top3);
    const entry: MlHistoryEntry = { id: Date.now(), date: new Date().toISOString().slice(0, 10), values: [...values], top: top3 };
    setHistory((h) => { const next = [entry, ...h.filter((e) => JSON.stringify(e.values) !== JSON.stringify(values))].slice(0, 20); saveJSON('ab-ml-history', next); return next; });
    dispatchEvent(new Event('ab-ml-updated')); pushRow('predictions', { inputs: values, top_crop: top3[0]?.crop || '', confidence: top3[0]?.probability || 0 });
  };
  const cropName = (crop: string) => { const n = CROP_NAMES[crop]; return n ? (lang === 'bn' ? n.bn : n.en) : crop; };
  const resultText = () => result ? [
    `${t.brand} — ${t.result} (${new Date().toISOString().slice(0, 10)})`,
    ...values.map((v, i) => `${fieldLabels(lang)[i]}: ${v}`),
    ...result.map((r) => `${cropName(r.crop)}: ${(r.probability * 100).toFixed(1)}% (${t.probability})`),
    t.smallNote,
  ].join('\n') : '';
  const doCopy = async () => setMsg(await copyText(resultText()) ? t.copied : t.copyFailed);
  const doShare = async () => {
    const text = resultText();
    if (navigator.share) { try { await navigator.share({ title: t.mlTitle, text }); return; } catch { } }
    setMsg(await copyText(text) ? t.shareFallback : t.copyFailed);
  };
  const speakResult = () => {
    if (!result) return;
    const text = lang === 'bn'
      ? `আপনার মাটির জন্য সেরা ফসল ${cropName(result[0].crop)}। সম্ভাবনা ${(result[0].probability * 100).toFixed(0)} শতাংশ।` + (result[1] ? ` বিকল্প ফসল ${cropName(result[1].crop)}, সম্ভাবনা ${(result[1].probability * 100).toFixed(0)} শতাংশ।` : '')
      : `The best crop for your soil is ${cropName(result[0].crop)}, with ${(result[0].probability * 100).toFixed(0)} percent probability.` + (result[1] ? ` Alternative: ${cropName(result[1].crop)}, ${(result[1].probability * 100).toFixed(0)} percent.` : '');
    speakText(text, lang, () => setMsg(t.voiceNoBn));
  };
  const top = result?.[0];
  const profile = top ? ML_PROFILES[top.crop] : null;
  const mismatches = profile ? values.filter((v, i) => v < profile[i][0] || v > profile[i][2]).length : 0;
  const ood = profile ? Math.sqrt(values.reduce((sum, v, i) => {
    const span = Math.max(1e-9, FIELDS[i].max - FIELDS[i].min);
    const d = (v - profile[i][1]) / span; return sum + d * d;
  }, 0) / values.length) : 0;
  const rel = blocked || out ? 'red' : top && (top.probability < 0.7 || ph < 4.5 || ph > 8.5 || mismatches >= 3) ? 'yellow' : 'green';
  const seasonFit = top ? seasonFitOf(top.crop) : null;
  const fieldRow = (i: number) => { const f = FIELDS[i]; return (
    <label key={f.key} className="field ml-field"><span className="field-head"><span>{labels[i]}</span>
      <input type="number" step={f.step} value={Number.isNaN(values[i]) ? '' : values[i]}
        onChange={(e) => { const v = e.target.value === '' ? NaN : +e.target.value; setValues(values.map((x, j) => (j === i ? v : x))); setResult(null); }} /></span>
      <input type="range" aria-label={labels[i]} min={f.min} max={f.max} step={f.step} value={Number.isNaN(values[i]) ? f.example : Math.min(f.max, Math.max(f.min, values[i]))}
        onChange={(e) => { setValues(values.map((x, j) => (j === i ? +e.target.value : x))); setResult(null); }} />
      <small>{t.datasetRange}: {fmtNum(f.min, lang)} – {fmtNum(f.max, lang)}</small></label>); };
  return (
    <section className="section page ml-page reveal"><PageHeading text={t.mlTitle} lang={lang} lowData={lowData} /><p className="lead">{t.mlText}</p>
      <div className="ml-grid">
      <div className="ml-card ml-input-card">
        <div className="ml-group"><h3>🟤 {t.soilGroup}</h3>{[0, 1, 2, 5].map(fieldRow)}</div>
        <div className="ml-group"><h3>🌤️ {t.weatherGroup}</h3>{[3, 4, 6].map(fieldRow)}</div>
        <div className="ml-actionbar">
          <button className="primary ml-find" onClick={run}>🌾 {t.predict}</button>
          <button className="ghost dark" onClick={() => { setValues(FIELDS.map((f) => f.example)); setResult(null); setBlocked(false); setMsg(''); }}>{t.example}</button>
          <button className="ghost dark" onClick={() => { setValues(FIELDS.map(() => NaN)); setResult(null); setBlocked(false); setMsg(''); }}>{t.reset}</button>
        </div>
        <details className="details ml-preset-details"><summary>📍 {t.weatherPreset}</summary><div className="preset-box">
          <h4>{t.weatherPreset}</h4>
          <label className="field compact"><span>{t.selectDistrict}</span>
            <select value={presetDistrict} onChange={(e) => setPresetDistrict(+e.target.value)}>
              {DISTRICTS.map((d, i) => <option key={d.en} value={i}>{lang === 'bn' ? d.bn : d.en}</option>)}
            </select></label>
          <button className="ghost dark" onClick={fetchPreset} disabled={lowData} title={lowData ? t.lowDataWeather : undefined}>{t.useDistrictWeather}</button>
          <small>{lowData ? t.lowDataWeather : t.weatherPresetNote}</small>
          <button className="ghost dark" onClick={fetchClimate} disabled={lowData} title={lowData ? t.lowDataWeather : undefined}>🗓️ {t.climatePreset}</button>
          <small>{t.climateNoteW2b}</small>
        </div></details>
        {msg && <p className="status-msg" role="status">{msg}</p>}
        {(blocked || out) && <p className="warn red">🔴 {t.outRange}</p>}
        {!out && ph > 8.5 && <p className="warn red">⚠️ {t.extremeAlkaline}</p>}
        {!out && ph < 4.5 && <p className="warn red">⚠️ {t.extremeAcid}</p>}
      </div>
      <div className="ml-card ml-result-card" aria-live="polite">
        <h3>{t.result}</h3>
        {!top && !blocked && <div className="ml-empty"><span className="ml-empty-icon">🌱</span><p>{t.resultHint}</p></div>}
        {blocked && <p className="warn red">🔴 {t.outRange}</p>}
        {top && (<>
          <div className="ml-hero">
            {!lowData && ML_CROP_PHOTOS[top.crop]
              ? <img className="ml-hero-photo" src={ML_CROP_PHOTOS[top.crop]} alt={cropName(top.crop)} decoding="async" fetchPriority="high" />
              : <span className="ml-hero-icon">{CROP_NAMES[top.crop]?.icon}</span>}
            <div><small>{t.bestForYou}</small>
              <strong>{cropName(top.crop)}</strong>
              <span className="ml-hero-pct">{fmtNum((top.probability * 100).toFixed(1), lang)}% {t.probability}</span></div>
            <span className={`rel-pill ${rel}`}>{rel === 'green' ? '🟢 ' + t.relGreen : rel === 'yellow' ? '🟡 ' + t.relYellow : '🔴 ' + t.relRed}</span>
          </div>
          <p className={`season-badge ${seasonFit === true ? 'fit' : 'caution'}`}>🗓️ {seasonOf(lang)} · {seasonFit === true ? t.seasonFit : seasonFit === false ? t.seasonMismatch : t.seasonUnknown}</p>
          <p className="season-context-note">{t.seasonContextNote}</p>
          {top.probability < 0.5 && <p className="warn amber">⚠️ {t.lowConf}</p>}
          {result!.length > 1 && <div className="ml-ranked">{result!.slice(1).map((r, idx) => { const name = CROP_NAMES[r.crop]; return (
            <div key={r.crop} className="result"><div className="result-head"><span className="rank-name">{!lowData && ML_CROP_PHOTOS[r.crop] ? <img className="rank-photo" src={ML_CROP_PHOTOS[r.crop]} alt="" loading="lazy" decoding="async" /> : name?.icon} <small className="rank-label">{idx === 0 ? t.secondBest : t.thirdBest}</small> {lang === 'bn' ? name?.bn : name?.en}</span><b>{fmtNum((r.probability * 100).toFixed(1), lang)}%</b></div>
            <div className="bar"><i style={{ width: `${Math.max(2, r.probability * 100)}%` }} /></div>
            {(() => { const fit = seasonFitOf(r.crop); return <span className={`season-chip ${fit === true ? 'fit' : fit === false ? 'caution' : 'unknown'}`}>{fit === true ? '✓ ' + t.seasonFitShort : fit === false ? '⚠ ' + t.seasonMismatchShort : '? ' + t.seasonUnknownShort}</span>; })()}
            </div>); })}
          </div>}
          <button className="primary ml-voice-big" onClick={speakResult}>🔊 {t.listenResult}</button>
          <button className="ghost dark ml-how-btn" onClick={() => setShowHow(true)}>
            ▶ {lang === 'bn' ? 'দেখুন কীভাবে কাজ করে' : 'Watch how it works'}
          </button>
          {showHow && (
            <HowItWorks
              lang={lang}
              values={values}
              labels={labels}
              topCrop={top.crop}
              topProbability={top.probability}
              seasonText={seasonOf(lang)}
              seasonFit={seasonFit}
              photo={ML_CROP_PHOTOS[top.crop]}
              lowData={lowData}
              onClose={() => setShowHow(false)}
            />
          )}
          <p className="ml-smallnote">ℹ️ {t.smallNote}</p>
          <div className="ml-actions">
            <button className="ghost dark small-btn" onClick={doCopy}>📋 {t.copy}</button>
            <button className="ghost dark small-btn" onClick={doShare}>↗ {t.share}</button>
            <button className="ghost dark small-btn" onClick={() => printDocument(`${t.brand} — ${t.result}`, resultText().split('\n'))}>🖨️ {t.printPdf}</button>
            <button className="ghost dark small-btn" onClick={pdfReport}>📄 {t.pdfReport}</button>
          </div>
        </>)}
              </div></div>
      <details className="details ml-details ml-research-details"><summary>🔬 {t.detailsResearch}</summary>
          {top && profile && (<><h4>{t.whyCrop} {CROP_NAMES[top.crop]?.icon} {lang === 'bn' ? CROP_NAMES[top.crop]?.bn : CROP_NAMES[top.crop]?.en}</h4>
            <div className="table-wrap"><table className="profile-table"><thead><tr><th></th><th>{t.yourValue}</th><th>{t.typical}</th><th>{t.median}</th><th></th></tr></thead>
            <tbody>{values.map((v, i) => { const [lo, med, hi] = profile[i]; const state = v < lo ? 'low' : v > hi ? 'high' : 'in'; return (
              <tr key={i}><td>{labels[i]}</td><td>{fmtNum(v, lang)}</td><td>{fmtNum(lo, lang)} – {fmtNum(hi, lang)}</td><td>{fmtNum(med, lang)}</td>
              <td><span className={`match ${state}`}>{state === 'in' ? '✓ ' + t.matchIn : state === 'low' ? '↓ ' + t.matchLow : '↑ ' + t.matchHigh}</span></td></tr>); })}
            </tbody></table></div><p>{t.profileNote}</p>
            <h4>{t.oodTitle}</h4><p>{t.oodText}</p>
            <p className="ood-line"><span className={`match ${ood < 0.12 ? 'in' : ood < 0.25 ? 'low' : 'high'}`}>{ood < 0.12 ? t.oodNear : ood < 0.25 ? t.oodMid : t.oodFar}</span>
            <span>{fmtNum(mismatches, lang)}/{fmtNum(7, lang)} · {t.matchScore}</span></p>
            <p>{t.oodDetail}</p>
            <h4>{t.contribTitle}</h4><p>{t.contribText}</p>
            <div className="contrib-list">{values.map((v, i) => {
              const dist = Math.abs(v - profile[i][1]) / Math.max(1e-9, FIELDS[i].max - FIELDS[i].min);
              const inside = v >= profile[i][0] && v <= profile[i][2];
              return (<div key={i} className="contrib-row"><span>{labels[i]}</span>
                <div className="bar contrib-bar"><i className={inside ? 'good' : 'away'} style={{ width: `${Math.min(100, dist * 220)}%` }} /></div>
                <span className={`match ${inside ? 'in' : 'high'}`}>{inside ? '✓ ' + t.supports : '↗ ' + t.pullsAway}</span></div>); })}
            </div>
            <h4>{t.occlusionTitle}</h4><p>{t.occlusionText}</p>
            <div className="contrib-list">{(() => {
              const MEDIANS = [37, 51, 32, 25.6, 80.5, 6.43, 94.9];
              const drops = values.map((v, i) => {
                const alt = values.map((x, j) => (j === i ? MEDIANS[j] : x));
                const p = predictCrops(alt).find((r) => r.crop === top.crop)?.probability ?? 0;
                return { i, drop: top.probability - p };
              }).sort((a, b) => b.drop - a.drop);
              const max = Math.max(0.01, ...drops.map((d) => Math.abs(d.drop)));
              return drops.map(({ i, drop }) => (
                <div key={i} className="contrib-row"><span>{labels[i]}</span>
                  <div className="bar contrib-bar"><i className={drop > 0.01 ? 'good' : 'away'} style={{ width: `${Math.min(100, (Math.abs(drop) / max) * 100)}%` }} /></div>
                  <span className={`match ${drop > 0.01 ? 'in' : 'low'}`}>{fmtNum((drop * 100).toFixed(1), lang)}% {t.probDrop}</span></div>));
            })()}
            </div>
            <h4>{t.calibTitle}</h4><p>{t.calibText}</p>
            <div className="conf-gauge" role="img" aria-label={`${t.probability} ${fmtNum((top.probability * 100).toFixed(1), lang)}%`}>
              <span className="conf-band low">{t.confBandLow}<small>{fmtNum(50, lang)}%</small></span>
              <span className="conf-band mid">{t.confBandMid}<small>{fmtNum(70, lang)}%</small></span>
              <span className="conf-band high">{t.confBandHigh}</span>
              <i className="conf-marker" style={{ left: `${Math.min(98, Math.max(1, top.probability * 100))}%` }} />
            </div></>)}
          <h4>{t.modelInfo}</h4>
          <ul><li>{t.algo}: {lang === 'bn' ? 'র‍্যান্ডম ফরেস্ট' : 'Random Forest'} ({fmtNum(300, lang)} {t.trees})</li>
          <li>{fmtNum('2,200', lang)} {t.records} · {fmtNum(22, lang)} {t.crops}</li>
          <li>{t.cvAccuracy}: {fmtNum('99.49', lang)}% · {t.accuracy}: {fmtNum('99.32', lang)}%</li></ul>
          <p>{t.probExplain}</p>
          <p>🗓️ {t.seasonCaution}</p>
          <h4>{t.modelCard}</h4><p>{t.modelVersion}: AgroBangla {fmtNum('9.5', lang)} · Random Forest ({fmtNum(300, lang)} {t.trees})</p>
          <p>{t.dataProvenance}</p><p>{t.intendedUse}</p><p>{t.notUse}</p><p>{t.dataNote}</p><p>{t.disclaimer}</p>
      <div className="panel ml-dashboard"><h3>📊 {t.dashboard}</h3><p className="lead small">{t.dashboardText}</p>
        <div className="metric-cards">
          <div className="metric-card"><b>{fmtNum('99.49', lang)}%</b><span>{t.metricCv}</span></div>
          <div className="metric-card"><b>{fmtNum('99.32', lang)}%</b><span>{t.metricTest} · {fmtNum('437/440', lang)} {t.correctOf}</span></div>
          <div className="metric-card"><b>{fmtNum('99.32', lang)}%</b><span>{t.metricF1}</span></div>
          <div className="metric-card"><b>{fmtNum('1,760', lang)} / {fmtNum('440', lang)}</b><span>{t.trainRows} / {t.testRows}</span></div>
        </div>
        <div className="dash-grid">
          <div><h4>{t.featureImp}</h4>
            {FEATURE_IMPORTANCE.map((v, i) => ({ v, i })).sort((a, b) => b.v - a.v).map(({ v, i }) => (
              <div key={i} className="imp-row"><span>{labels[i]}</span>
                <div className="bar"><i style={{ width: `${(v / 0.2215) * 100}%` }} /></div>
                <b>{fmtNum((v * 100).toFixed(1), lang)}%</b></div>))}
            <h4>{t.modelCompare}</h4>
            <div className="table-wrap"><table className="profile-table"><thead><tr><th>{t.modelName}</th><th>{t.metricCv}</th><th>{t.metricTest}</th><th>{t.metricF1}</th></tr></thead>
            <tbody>{MODEL_COMPARISON.map((m) => (
              <tr key={m.name} className={m.name === 'Random Forest' ? 'best-row' : ''}><td>{m.name}</td>
              <td>{fmtNum(m.cv.toFixed(2), lang)}%</td><td>{fmtNum(m.test.toFixed(2), lang)}%</td><td>{fmtNum(m.f1.toFixed(2), lang)}%</td></tr>))}
            </tbody></table></div>
          </div>
          <div><h4>{t.confusion}</h4>
            <div className="confusion-wrap"><div className="confusion" role="img" aria-label={t.confusion}>
              {MODEL_CLASSES.map((actual) => MODEL_CLASSES.map((pred) => {
                const n = actual === pred ? (CONFUSION_ERRORS[actual] ? 19 : 20) : CONFUSION_ERRORS[actual] === pred ? 1 : 0;
                return <span key={actual + pred} title={`${cropName(actual)} → ${cropName(pred)}: ${n}`}
                  className={`conf-cell ${n === 20 ? 'c20' : n === 19 ? 'c19' : n === 1 ? 'c1' : ''}`}>{n || ''}</span>;
              }))}
            </div></div>
            <p className="lead small">{t.confusionNote}</p>
          </div>
        </div>
        <h4>{t.whatIf}</h4><p className="lead small">{t.whatIfText}</p>
        {(() => {
          const base = values.map((v, i) => Number.isNaN(v) ? FIELDS[i].example : Math.min(FIELDS[i].max, Math.max(FIELDS[i].min, v)));
          const topCrop = (result?.[0] ?? predictCrops(base)[0]).crop;
          const f = FIELDS[wiFeature];
          const pts = Array.from({ length: 25 }, (_, k) => {
            const x = f.min + (f.max - f.min) * k / 24;
            const trial = base.map((v, i) => i === wiFeature ? x : v);
            const prob = predictCrops(trial).find((r) => r.crop === topCrop)?.probability ?? 0;
            return { x, prob };
          });
          const line = pts.map((pt, k) => `${k === 0 ? 'M' : 'L'}${(pt.x - f.min) / (f.max - f.min) * 560 + 20},${170 - pt.prob * 150}`).join(' ');
          const wiTrial = base.map((v, i) => i === wiFeature ? wiValue : v);
          const wiTop = predictCrops(wiTrial)[0];
          const markerX = (wiValue - f.min) / (f.max - f.min) * 560 + 20;
          return (<div className="whatif">
            <label className="field compact"><span>{t.selectFeature}</span>
              <select value={wiFeature} onChange={(e) => { const i = +e.target.value; setWiFeature(i); setWiValue(base[i]); }}>
                {FIELDS.map((ff, i) => <option key={ff.key} value={i}>{labels[i]}</option>)}
              </select></label>
            <svg className="whatif-chart" viewBox="0 0 600 190" role="img" aria-label={t.whatIf}>
              <line x1="20" y1="170" x2="580" y2="170" className="axis" /><line x1="20" y1="20" x2="20" y2="170" className="axis" />
              <path d={line} className="wi-line" fill="none" />
              <line x1={markerX} y1="20" x2={markerX} y2="170" className="wi-marker" />
              <text x="20" y="188">{fmtNum(f.min, lang)}</text><text x="545" y="188">{fmtNum(f.max, lang)}</text>
            </svg>
            <input type="range" aria-label={labels[wiFeature]} min={f.min} max={f.max} step={f.step} value={wiValue}
              onChange={(e) => setWiValue(+e.target.value)} />
            <p className="total">{labels[wiFeature]}: <b>{fmtNum(wiValue, lang)}</b> · {t.atValue}: <b>{cropName(wiTop.crop)} {fmtNum((wiTop.probability * 100).toFixed(1), lang)}%</b></p>
          </div>);
        })()}
        {result && (<><h4>{t.radarTitle}</h4><p className="lead small">{t.radarText}</p>
        {(() => {
          const norm = (v: number, i: number) => Math.min(1, Math.max(0, (v - FIELDS[i].min) / (FIELDS[i].max - FIELDS[i].min)));
          const point = (vals: number[], i: number) => {
            const a = (Math.PI * 2 * i) / 7 - Math.PI / 2; const r = 78 * norm(vals[i], i);
            return `${110 + r * Math.cos(a)},${100 + r * Math.sin(a)}`;
          };
          const poly = (vals: number[]) => vals.map((_, i) => point(vals, i)).join(' ');
          const colors = ['#16a34a', '#d97706', '#2563eb'];
          return (<div className="radar-wrap">
            <svg className="radar" viewBox="-42 -14 304 228" role="img" aria-label={t.radarTitle}>
              {[0.33, 0.66, 1].map((r) => <polygon key={r} className="radar-grid"
                points={FIELDS.map((_, i) => { const a = (Math.PI * 2 * i) / 7 - Math.PI / 2; return `${110 + 78 * r * Math.cos(a)},${100 + 78 * r * Math.sin(a)}`; }).join(' ')} />)}
              {result.map((r, idx) => ML_PROFILES[r.crop] && (
                <polygon key={r.crop} points={poly(ML_PROFILES[r.crop].map((pr) => pr[1]))}
                  fill={colors[idx]} fillOpacity="0.16" stroke={colors[idx]} strokeWidth="2" />))}
              <polygon points={poly(values)} fill="none" stroke="currentColor" strokeWidth="2.5" strokeDasharray="5 3" />
              {FIELDS.map((ff, i) => { const a = (Math.PI * 2 * i) / 7 - Math.PI / 2;
                return <text key={ff.key} x={110 + 96 * Math.cos(a)} y={100 + 92 * Math.sin(a)} textAnchor="middle">{labels[i]}</text>; })}
            </svg>
            <ul className="radar-legend">
              <li><i className="swatch dash" />{t.yourSoil}</li>
              {result.map((r, idx) => <li key={r.crop}><i className="swatch" style={{ background: colors[idx] }} />{cropName(r.crop)} {fmtNum((r.probability * 100).toFixed(1), lang)}%</li>)}
            </ul>
          </div>);
        })()}</>)}
      </div>
      <ResearchSection lang={lang} labels={labels} cropName={cropName} fmt={(v) => fmtNum(v, lang)} />
      <div className="panel"><div className="section-head"><h3>{t.history}</h3>
        {history.length > 0 && <button className="ghost dark small-btn" onClick={() => { setHistory([]); saveJSON('ab-ml-history', []); }}>{t.clearHistory}</button>}</div>
        {history.length === 0 ? <p>{t.noHistory}</p> : (
          <ul className="history-list">{history.map((h) => (
            <li key={h.id}><span>{fmtNum(h.date, lang)} · {h.top.map((r) => `${cropName(r.crop)} ${fmtNum((r.probability * 100).toFixed(1), lang)}%`).join(' · ')}</span>
              <span className="row action-row">
                <button className="ghost dark small-btn" onClick={() => { setValues(h.values); setBlocked(false); setResult(predictCrops(h.values).filter((r) => r.probability > 0.004).slice(0, 3)); scrollTo({ top: 0, behavior: 'smooth' }); }}>{t.restore}</button>
                <button className="mini-btn" onClick={() => { if (!confirm(lang === 'bn' ? 'এই ফলাফলটি মুছবেন?' : 'Delete this result?')) return; setHistory((all) => { const next = all.filter((e) => e.id !== h.id); saveJSON('ab-ml-history', next); return next; }); }}>{t.remove}</button>
              </span></li>))}
          </ul>)}
      </div>
      </details>
      {showScroll && <button className="scroll-chevrons" onClick={() => scrollBy({ top: Math.round(innerHeight * 0.8), behavior: 'smooth' })} aria-label={t.scrollMore} title={t.scrollMore}><span aria-hidden="true" /><span aria-hidden="true" /></button>}
      </section>
  );
}

function PlannerPage({ lang, lowData, sel, setSel }: { lang: Lang; lowData: boolean; sel: number; setSel: (n: number) => void }) {
  const t = T[lang];
  const [query, setQuery] = useState(''); const [seasonFilter, setSeasonFilter] = useState<'all' | SeasonCode>('all');
  const [soil, setSoil] = useState<number[]>(FIELDS.map((f) => f.example));
  const [favs, setFavs] = useState<string[]>(() => loadJSON('ab-fav-crops', []));
  const [favOnly, setFavOnly] = useState(false); const [sort, setSort] = useState<'name' | 'season' | 'match'>('name');
  const [msg, setMsg] = useState('');
  const [sowMonth, setSowMonth] = useState(new Date().getMonth());
  const [cmpA, setCmpA] = useState(0); const [cmpB, setCmpB] = useState(1); const [detailOpen, setDetailOpen] = useState(false);
  const c = GUIDE[sel]; const labels = fieldLabels(lang);
  const monthList = t.monthNames.split(',');
  const EN_MONTHS = ['January','February','March','April','May','June','July','August','September','October','November','December'];
  const sowMonthsOf = (g: GuideCrop) => EN_MONTHS.map((m, i) => (g.sowEn.includes(m) ? i : -1)).filter((i) => i >= 0);
  const sowNow = GUIDE.map((g, i) => ({ g, i })).filter(({ g }) => sowMonthsOf(g).includes(sowMonth));
  const toggleFav = (en: string) => setFavs((f) => { const next = f.includes(en) ? f.filter((x) => x !== en) : [...f, en]; saveJSON('ab-fav-crops', next); return next; });
  const matchOf = (g: GuideCrop) => soil.filter((v, i) => v >= g.profile[i][0] && v <= g.profile[i][1]).length;
  const shown = GUIDE.map((g, i) => ({ g, i })).filter(({ g }) =>
    (seasonFilter === 'all' || g.seasons.includes(seasonFilter)) &&
    (!favOnly || favs.includes(g.en)) &&
    (g.bn.includes(query) || g.en.toLowerCase().includes(query.toLowerCase())))
    .sort((a, b) => sort === 'season' ? b.g.seasons.length - a.g.seasons.length
      : sort === 'match' ? matchOf(b.g) - matchOf(a.g)
      : (lang === 'bn' ? a.g.bn : a.g.en).localeCompare(lang === 'bn' ? b.g.bn : b.g.en, lang === 'bn' ? 'bn' : 'en'));
  const planText = () => [
    `${t.brand} — ${t.plannerTitle}: ${lang === 'bn' ? c.bn : c.en}`,
    `${t.season}: ${c.seasons.map((code) => t[code]).join(' · ')}`,
    `${t.sowing}: ${lang === 'bn' ? c.sowBn : c.sowEn}`,
    `${t.soil}: ${lang === 'bn' ? c.soilBn : c.soilEn}`,
    `${t.note}: ${lang === 'bn' ? c.noteBn : c.noteEn}`,
    `${t.matchScore}: ${matchOf(c)}/7 ${t.ofSeven}`,
    t.guideSource,
  ].join('\n');
  const matches = soil.filter((v, i) => v >= c.profile[i][0] && v <= c.profile[i][1]).length;
  const seasonName = (code: SeasonCode) => t[code];
  return (
    <section className="section page reveal"><PageHeading text={t.plannerTitle} lang={lang} lowData={lowData} /><p className="lead">{t.plannerText}</p>
      <p className="season-banner">🗓️ {t.seasonNow}: <strong>{seasonOf(lang)}</strong></p>
      <div className="filter-row">
        <input className="search" type="search" aria-label={t.searchCrop} placeholder={t.searchCrop} value={query} onChange={(e) => setQuery(e.target.value)} />
        <div className="seg wide">
          <button className={seasonFilter === 'all' ? 'on' : ''} aria-pressed={seasonFilter === 'all'} onClick={() => setSeasonFilter('all')}>{t.allSeasons}</button>
          {(['rabi', 'kharif1', 'kharif2'] as SeasonCode[]).map((code) => (
            <button key={code} className={seasonFilter === code ? 'on' : ''} aria-pressed={seasonFilter === code} onClick={() => setSeasonFilter(code)}>{seasonName(code)}</button>))}
        </div>
      </div>
      <div className="filter-row">
        <button className={`crop-chip ${favOnly ? 'selected' : ''}`} aria-pressed={favOnly} onClick={() => setFavOnly(!favOnly)}>★ {t.favoritesOnly} ({fmtNum(favs.length, lang)})</button>
        <label className="sort-label">{t.sortBy}
          <select className="division-select" value={sort} onChange={(e) => setSort(e.target.value as typeof sort)}>
            <option value="name">{t.sortName}</option><option value="season">{t.sortSeason}</option><option value="match">{t.sortMatch}</option>
          </select></label>
        {(query || seasonFilter !== 'all' || favOnly) && <button className="ghost dark small-btn" onClick={() => { setQuery(''); setSeasonFilter('all'); setFavOnly(false); }}>{t.clearFilters}</button>}
      </div>
      <h3>{t.cropGuide} ({fmtNum(shown.length, lang)})</h3>
      {shown.length === 0 ? <div className="empty-state"><p>{t.noResults}</p>
        <button className="ghost dark small-btn" onClick={() => { setQuery(''); setSeasonFilter('all'); setFavOnly(false); }}>{t.clearFilters}</button></div> : (
      <div className="cards guide-cards">{shown.map(({ g, i }) => (
        <div key={g.en} className="card-wrap">
          <button className={`card guide-card ${i === sel ? 'selected' : ''}`} aria-pressed={i === sel} onClick={() => { setSel(i); setDetailOpen(true); }} aria-haspopup="dialog">
            {!lowData && CROP_PHOTOS[g.en]
              ? <span className="guide-photo"><img src={`images/crops/${CROP_PHOTOS[g.en]}.jpg`} alt={lang === 'bn' ? g.bn : g.en} loading="lazy" decoding="async" /></span>
              : <span className="card-icon chip-green">{g.icon}</span>}
            <strong>{lang === 'bn' ? g.bn : g.en}</strong>
            <span>{g.seasons.map(seasonName).join(' · ')}</span>
            <span>{t.matchScore}: {fmtNum(matchOf(g), lang)}/{fmtNum(7, lang)}</span></button>
          <button className="fav-btn" aria-pressed={favs.includes(g.en)} aria-label={`${favs.includes(g.en) ? t.favorited : t.favorite}: ${lang === 'bn' ? g.bn : g.en}`} onClick={() => toggleFav(g.en)}>{favs.includes(g.en) ? '★' : '☆'}</button>
        </div>))}
      </div>)}
      <div className="panel"><h3>🗓️ {t.sowCalendar}</h3><p className="lead small">{t.sowCalendarText}</p>
        <div className="month-strip" role="group" aria-label={t.sowCalendar}>
          {monthList.map((m, i) => <button key={m} className={`month-btn ${i === sowMonth ? 'on' : ''} ${i === new Date().getMonth() ? 'now' : ''}`} aria-pressed={i === sowMonth} onClick={() => setSowMonth(i)}>{m}{i === new Date().getMonth() ? ` · ${t.nowMarker}` : ''}</button>)}
        </div>
        <h4>{t.sowThisMonth}: {monthList[sowMonth]} ({fmtNum(sowNow.length, lang)})</h4>
        {sowNow.length === 0 ? <p>{t.noResults}</p> : <div className="crop-strip">{sowNow.map(({ g, i }) => (
          <button key={g.en} className="crop-chip" onClick={() => setSel(i)}>{!lowData && CROP_PHOTOS[g.en] ? <img className="chip-photo" src={`images/crops/${CROP_PHOTOS[g.en]}.jpg`} alt="" loading="lazy" decoding="async" /> : <span>{g.icon}</span>}{lang === 'bn' ? g.bn : g.en}</button>))}</div>}
      </div>
      <div className="panel"><h3>⚖️ {t.compareTwo}</h3><p className="lead small">{t.compareTwoText}</p>
        <div className="compare-grid">
          <label className="field compact"><span>{t.firstCrop}</span>
            <select value={cmpA} onChange={(e) => setCmpA(+e.target.value)}>{GUIDE.map((g, i) => <option key={g.en} value={i}>{lang === 'bn' ? g.bn : g.en}</option>)}</select></label>
          <label className="field compact"><span>{t.secondCrop}</span>
            <select value={cmpB} onChange={(e) => setCmpB(+e.target.value)}>{GUIDE.map((g, i) => <option key={g.en} value={i}>{lang === 'bn' ? g.bn : g.en}</option>)}</select></label>
        </div>
        <div className="table-wrap"><table className="profile-table compare-two"><thead><tr><th></th>
          {[cmpA, cmpB].map((idx) => { const g = GUIDE[idx]; return <th key={idx}>{!lowData && CROP_PHOTOS[g.en] ? <img className="compare-photo" src={`images/crops/${CROP_PHOTOS[g.en]}.jpg`} alt="" loading="lazy" decoding="async" /> : g.icon} {lang === 'bn' ? g.bn : g.en}</th>; })}
          </tr></thead><tbody>
          <tr><td>{t.season}</td>{[cmpA, cmpB].map((idx) => <td key={idx}>{GUIDE[idx].seasons.map(seasonName).join(' · ')}</td>)}</tr>
          <tr><td>{t.sowing}</td>{[cmpA, cmpB].map((idx) => <td key={idx}>{lang === 'bn' ? GUIDE[idx].sowBn : GUIDE[idx].sowEn}</td>)}</tr>
          <tr><td>{t.soil}</td>{[cmpA, cmpB].map((idx) => <td key={idx}>{lang === 'bn' ? GUIDE[idx].soilBn : GUIDE[idx].soilEn}</td>)}</tr>
          <tr><td>{t.matchScore}</td>{[cmpA, cmpB].map((idx) => <td key={idx}><b>{fmtNum(matchOf(GUIDE[idx]), lang)}/{fmtNum(7, lang)}</b> {t.ofSeven}</td>)}</tr>
          <tr><td>{t.note}</td>{[cmpA, cmpB].map((idx) => <td key={idx}>{lang === 'bn' ? GUIDE[idx].noteBn : GUIDE[idx].noteEn}</td>)}</tr>
        </tbody></table></div>
      </div>
      <div className="panel"><h3>{t.reverse}: {c.icon} {lang === 'bn' ? c.bn : c.en}</h3>
        <label className="field"><span>{t.selectCrop}</span>
          <select value={sel} onChange={(e) => setSel(+e.target.value)}>{GUIDE.map((g, i) => <option key={g.en} value={i}>{lang === 'bn' ? g.bn : g.en}</option>)}</select></label>
        <dl className="dl">
          <div><dt>{t.season}</dt><dd>{c.seasons.map(seasonName).join(' · ')}</dd></div>
          <div><dt>{t.sowing}</dt><dd>{lang === 'bn' ? c.sowBn : c.sowEn}</dd></div>
          <div><dt>{t.soil}</dt><dd>{lang === 'bn' ? c.soilBn : c.soilEn}</dd></div>
          <div><dt>{t.note}</dt><dd>{lang === 'bn' ? c.noteBn : c.noteEn}</dd></div>
        </dl>
        <h4>{t.compareTitle}</h4><p className="lead small">{t.compareText}</p>
        <div className="compare-grid">
          {FIELDS.map((f, i) => (
            <label key={f.key} className="field compact"><span>{labels[i]}</span>
              <input type="number" step={f.step} value={soil[i]} onChange={(e) => setSoil(soil.map((x, j) => (j === i ? +e.target.value : x)))} />
              <small>{t.typical}: {fmtNum(c.profile[i][0], lang)} – {fmtNum(c.profile[i][1], lang)}</small>
              <span className={`match ${soil[i] < c.profile[i][0] ? 'low' : soil[i] > c.profile[i][1] ? 'high' : 'in'}`}>
                {soil[i] < c.profile[i][0] ? '↓ ' + t.matchLow : soil[i] > c.profile[i][1] ? '↑ ' + t.matchHigh : '✓ ' + t.matchIn}</span>
            </label>))}
        </div>
        <p className="total">{t.matchScore}: <b>{fmtNum(matches, lang)}/{fmtNum(7, lang)}</b> {t.ofSeven}</p>
        <div className="row action-row">
          <button className="ghost dark small-btn" aria-pressed={favs.includes(c.en)} onClick={() => toggleFav(c.en)}>{favs.includes(c.en) ? '★ ' + t.favorited : '☆ ' + t.favorite}</button>
          <button className="ghost dark small-btn" onClick={async () => setMsg(await copyText(planText()) ? t.copied : t.copyFailed)}>{t.copyPlan}</button>
          <button className="ghost dark small-btn" onClick={() => printDocument(`${t.brand} — ${lang === 'bn' ? c.bn : c.en}`, planText().split('\n'))}>{t.printPlan}</button>
          <button className="ghost dark small-btn" onClick={() => setSoil(FIELDS.map((f) => f.example))}>{t.example}</button>
          <button className="ghost dark small-btn" onClick={() => setSoil(FIELDS.map(() => 0))}>{t.reset}</button>
        </div>
        {msg && <p className="status-msg" role="status">{msg}</p>}
        <small>{t.guideSource}</small></div>
      {detailOpen && (() => { const nut = NUTRITION[c.en]; return (
        <div className="modal-backdrop" onClick={() => setDetailOpen(false)}>
          <div className="crop-modal" role="dialog" aria-modal="true" aria-label={lang === 'bn' ? c.bn : c.en} onClick={(e) => e.stopPropagation()}>
            <button className="modal-close" aria-label={t.close} onClick={() => setDetailOpen(false)}>✕</button>
            <div className="modal-visual">
              {!lowData && CROP_PHOTOS[c.en] ? <div className="modal-photos"><figure><img src={`images/crops/${CROP_PHOTOS[c.en]}.jpg`} alt={lang === 'bn' ? c.bn : c.en} loading="lazy" decoding="async" /><figcaption>{t.wholePhoto}</figcaption></figure>
              {CROP_CUT.has(CROP_PHOTOS[c.en]) && <figure><img src={`images/crops/${CROP_PHOTOS[c.en]}-cut.jpg`} alt="" loading="lazy" decoding="async" /><figcaption>{t.cutPhoto}</figcaption></figure>}</div>
              : <span className="modal-icon">{c.icon}</span>}
              <div className="modal-chips">{(lang === 'bn' ? nut?.nBn : nut?.nEn)?.map((n, i) => <span key={n} className="nut-chip" style={{ animationDelay: `${150 + i * 140}ms` }}>➜ {n}</span>)}</div>
            </div>
            <div className="modal-body"><h3>{lang === 'bn' ? c.bn : c.en}</h3>
              <p className="modal-meta">{t.season}: {c.seasons.map(seasonName).join(' · ')}<br />{t.sowing}: {lang === 'bn' ? c.sowBn : c.sowEn}<br />{t.soil}: {lang === 'bn' ? c.soilBn : c.soilEn}</p>
              <h4>🥗 {t.nutrition} — {t.contains}</h4>
              <ul className="modal-list">{(lang === 'bn' ? nut?.nBn : nut?.nEn)?.map((n) => <li key={n}>{n}</li>)}</ul>
              <h4>💚 {t.benefits}</h4>
              <ul className="modal-list benefits">{(lang === 'bn' ? nut?.bBn : nut?.bEn)?.map((b) => <li key={b}>{b}</li>)}</ul>
              <p className="modal-note">{lang === 'bn' ? c.noteBn : c.noteEn}</p>
              <div className="row action-row"><button className="primary" onClick={() => setDetailOpen(false)}>{t.close}</button></div>
            </div>
          </div>
        </div>); })()}
    </section>
  );
}

interface PriceEntry { product: string; price: number; market: string; date: string; unit?: string; source?: string; perKg?: number; }
interface Scenario { id: number; date: string; land: number; costs: number[]; yieldKg: number; sellPrice: number; profit: number; }
function MarketPage({ lang, lowData }: { lang: Lang; lowData: boolean }) {
  const t = T[lang];
  const [query, setQuery] = useState(''); const [cat, setCat] = useState<'all' | 'veg' | 'fruit' | 'grain' | 'spice'>('all');
  const [entries, setEntries] = useState<PriceEntry[]>(() => { try { return JSON.parse(localStorage.getItem('ab-prices') || '[]'); } catch { return []; } });
  const [product, setProduct] = useState(PRODUCTS[0].en); const [price, setPrice] = useState(50); const [marketName, setMarketName] = useState('');
  const [entryDate, setEntryDate] = useState(new Date().toISOString().slice(0, 10));
  const [unit, setUnit] = useState('kg'); const [priceSource, setPriceSource] = useState('own');
  const UNIT_KG: Record<string, number> = { kg: 1, maund: 40, quintal: 100, piece: 0 };
  const perKgOf = (e: PriceEntry) => e.perKg ?? e.price;
  const livePerKg = UNIT_KG[unit] > 0 && price > 0 ? price / UNIT_KG[unit] : null;
  const [editIndex, setEditIndex] = useState<number | null>(null); const [msg, setMsg] = useState('');
  const [scenarios, setScenarios] = useState<Scenario[]>(() => loadJSON('ab-scenarios', []));
  const [land, setLand] = useState(33); const [costs, setCosts] = useState([3000, 5000, 8000, 2000]);
  const [yieldKg, setYieldKg] = useState(800); const [sellPrice, setSellPrice] = useState(35);
  const total = costs.reduce((a, b) => a + (Number.isFinite(b) ? b : 0), 0);
  const revenue = yieldKg * sellPrice; const profit = revenue - total;
  const labels = [t.seedCost, t.fertCost, t.labourCost, t.otherCost];
  const cats: [typeof cat, string][] = [['all', t.catAll], ['veg', t.catVeg], ['fruit', t.catFruit], ['grain', t.catGrain], ['spice', t.catSpice]];
  const shown = PRODUCTS.filter((p) => (cat === 'all' || p.cat === cat) && (p.bn.includes(query) || p.en.toLowerCase().includes(query.toLowerCase())));
  const save = (next: PriceEntry[]) => { setEntries(next); saveJSON('ab-prices', next); };
  const add = () => {
    if (!(price > 0)) { setMsg(t.priceError); return; }
    if (!marketName.trim() || !entryDate || !priceSource) { setMsg(t.priceRequired); return; }
    const entry: PriceEntry = { product, price, market: marketName.trim(), date: entryDate, unit, source: priceSource, perKg: livePerKg !== null ? Math.round(livePerKg * 100) / 100 : price };
    if (editIndex !== null) { save(entries.map((e, i) => (i === editIndex ? entry : e))); setEditIndex(null); }
    else save([entry, ...entries]);
    setMsg(t.savedMsg);
  };
  const startEdit = (i: number) => { const e = entries[i]; setProduct(e.product); setPrice(e.price); setMarketName(e.market); setEntryDate(e.date); setUnit(e.unit || 'kg'); setPriceSource(e.source || 'own'); setEditIndex(i); setMsg(''); };
  const exportCsv = () => {
    const esc = (x: string | number) => `"${String(x).replace(/"/g, '""')}"`;
    const rows = [['date', 'product', 'price_taka', 'unit', 'price_taka_per_kg', 'market', 'source'], ...entries.map((e) => [e.date, e.product, e.price, e.unit || 'kg', perKgOf(e), e.market, e.source || 'own'])];
    downloadText('agrobangla-prices.csv', '\ufeff' + rows.map((r) => r.map(esc).join(',')).join('\n'), 'text/csv;charset=utf-8');
  };
  const trend = entries.filter((e) => e.product === product).slice(0, 7).reverse();
  const maxPrice = Math.max(1, ...trend.map((e) => perKgOf(e)));
  const productName = (en: string) => { const p = PRODUCTS.find((x) => x.en === en); return p ? `${p.icon} ${lang === 'bn' ? p.bn : p.en}` : en; };
  const taka = lang === 'bn' ? 'টাকা' : 'taka';
  return (
    <section className="section page reveal"><PageHeading text={t.marketTitle} lang={lang} lowData={lowData} /><p className="lead">{t.marketText}</p>
      {!lowData && <img src="images/market.jpg" alt="" className="banner-img" loading="lazy" decoding="async" />}
      <div className="panel"><h3>{t.govSources}</h3><ul className="links">
        <li><a href="https://market.dam.gov.bd/damweb/PublicPortal/index.php?L=E" target="_blank" rel="noreferrer">{t.dam}</a></li>
        <li><a href="https://tcb.gov.bd/pages/daily-rmps" target="_blank" rel="noreferrer">{t.tcb}</a></li>
        <li><a href="https://badc.gov.bd/" target="_blank" rel="noreferrer">{t.badc}</a></li></ul><p>{t.seedNote}</p></div>
      <div className="panel"><h3>{t.products}</h3>
        <div className="filter-row">
          <input className="search" type="search" aria-label={t.searchProduct} placeholder={t.searchProduct} value={query} onChange={(e) => setQuery(e.target.value)} />
          <div className="seg wide">{cats.map(([code, label]) => <button key={code} className={cat === code ? 'on' : ''} aria-pressed={cat === code} onClick={() => setCat(code)}>{label}</button>)}</div>
        </div>
        {shown.length === 0 ? <div className="empty-state"><p>{t.noResults}</p>
          <button className="ghost dark small-btn" onClick={() => { setQuery(''); setCat('all'); }}>{t.clearFilters}</button></div> : (
        <div className="crop-strip">{shown.map((p) => (
          <button key={p.en} className={`crop-chip ${product === p.en ? 'selected' : ''}`} aria-pressed={product === p.en} onClick={() => setProduct(p.en)}><span>{p.icon}</span>{lang === 'bn' ? p.bn : p.en}</button>))}
        </div>)}</div>
      <div className="panel"><h3>{t.myPrices} <span className="badge soft">{t.userData}</span></h3><p className="lead small">{t.myPricesText}</p>
        <div className="compare-grid">
          <label className="field compact"><span>{t.product}</span>
            <select value={product} onChange={(e) => setProduct(e.target.value)}>{PRODUCTS.map((p) => <option key={p.en} value={p.en}>{lang === 'bn' ? p.bn : p.en}</option>)}</select></label>
          <label className="field compact"><span>{t.priceAmount}</span><input type="number" min="0" value={price} onChange={(e) => setPrice(+e.target.value)} /></label>
          <label className="field compact"><span>{t.priceUnit}</span>
            <select value={unit} onChange={(e) => setUnit(e.target.value)}>
              <option value="kg">{t.unitKg}</option><option value="maund">{t.unitMaund}</option>
              <option value="quintal">{t.unitQuintal}</option><option value="piece">{t.unitPiece}</option>
            </select></label>
          <label className="field compact"><span>{t.marketName} *</span><input className="text-input" type="text" required value={marketName} onChange={(e) => setMarketName(e.target.value)} /></label>
          <label className="field compact"><span>{t.entryDate} *</span><input className="text-input" type="date" required value={entryDate} onChange={(e) => setEntryDate(e.target.value)} /></label>
          <label className="field compact"><span>{t.priceSource} *</span>
            <select value={priceSource} onChange={(e) => setPriceSource(e.target.value)}>
              <option value="own">{t.sourceOwn}</option><option value="dam">{t.sourceDam}</option>
              <option value="tcb">{t.sourceTcb}</option><option value="trader">{t.sourceTrader}</option>
            </select></label>
        </div>
        {livePerKg !== null && unit !== 'kg' && <p className="season-note">= {t.perKgEquals}: <b>{fmtNum(livePerKg.toFixed(2), lang)} {taka}/{t.unitKg}</b></p>}
        <p className="lead small">{t.marketGuide}</p>
        <div className="row action-row">
          <button className="primary" onClick={add}>{editIndex !== null ? t.saveChanges : t.addPrice}</button>
          {editIndex !== null && <button className="ghost dark" onClick={() => setEditIndex(null)}>{t.cancelEdit}</button>}
          {entries.length > 0 && <button className="ghost dark" onClick={exportCsv}>{t.exportCsv}</button>}
        </div>
        {msg && <p className="status-msg" role="status">{msg}</p>}
        {trend.length >= 1 && (<><h4>{t.trend7}: {productName(product)}</h4>
          <div className="trend">{trend.map((e, i) => (
            <div key={i} className="trend-col" title={`${e.market} · ${e.date}`}><span>{fmtNum(perKgOf(e), lang)}</span>
            <i style={{ height: `${Math.max(8, (perKgOf(e) / maxPrice) * 110)}px` }} /><small>{fmtNum(e.date.slice(5), lang)}</small></div>))}
          </div></>)}
        {entries.length === 0 ? <p>{t.noPrices}</p> : (
          <div className="table-wrap"><table className="profile-table"><thead><tr><th>{t.date}</th><th>{t.product}</th><th>{t.priceKg}</th><th>{t.changePrev}</th><th>{t.marketName}</th><th>{t.priceSource}</th><th></th></tr></thead>
          <tbody>{entries.slice(0, 14).map((e, i) => {
            const prev = entries.slice(i + 1).find((x) => x.product === e.product);
            const diff = prev ? perKgOf(e) - perKgOf(prev) : null;
            const srcLabel = e.source === 'dam' ? t.sourceDam : e.source === 'tcb' ? t.sourceTcb : e.source === 'trader' ? t.sourceTrader : t.sourceOwn;
            return (
            <tr key={i}><td>{fmtNum(e.date, lang)}</td><td>{productName(e.product)}</td>
            <td>{fmtNum(perKgOf(e), lang)}{e.unit && e.unit !== 'kg' ? <small> ({fmtNum(e.price, lang)}/{e.unit === 'maund' ? t.unitMaund : e.unit === 'quintal' ? t.unitQuintal : t.unitPiece})</small> : null}</td>
            <td>{diff === null ? t.noChange : <span className={`match ${diff > 0 ? 'high' : diff < 0 ? 'in' : 'low'}`}>{diff > 0 ? '↑ +' : diff < 0 ? '↓ ' : '= '}{fmtNum(Math.abs(diff).toFixed(2), lang)}</span>}</td>
            <td>{e.market || '—'}</td><td>{srcLabel}</td>
            <td><button className="mini-btn edit-btn" onClick={() => startEdit(i)}>{t.edit}</button>
            <button className="mini-btn" onClick={() => { if (!confirm(lang === 'bn' ? 'এই দামটি মুছবেন?' : 'Delete this price?')) return; save(entries.filter((_, j) => j !== i)); if (editIndex === i) setEditIndex(null); }}>{t.remove}</button></td></tr>); })}
          </tbody></table></div>)}
      </div>
      <div className="panel"><h3>{t.costTitle}</h3>
        <div className="compare-grid">
          <label className="field compact"><span>{t.land}</span><input type="number" min="1" value={land} onChange={(e) => setLand(+e.target.value)} /></label>
          {labels.map((label, i) => (<label key={label} className="field compact"><span>{label}</span>
            <input type="number" min="0" value={costs[i]} onChange={(e) => setCosts(costs.map((x, j) => (j === i ? +e.target.value : x)))} /></label>))}
          <label className="field compact"><span>{t.yieldKg}</span><input type="number" min="0" value={yieldKg} onChange={(e) => setYieldKg(+e.target.value)} /></label>
          <label className="field compact"><span>{t.sellPrice}</span><input type="number" min="0" value={sellPrice} onChange={(e) => setSellPrice(+e.target.value)} /></label>
        </div>
        <p className="total">{t.totalCost}: <b>{fmtNum(total.toLocaleString('en-US'), lang)} {taka}</b></p>
        <p>{t.perDecimal}: <b>{fmtNum(land > 0 ? Math.round(total / land).toLocaleString('en-US') : '0', lang)} {taka}</b></p>
        <p>{t.revenue}: <b>{fmtNum(revenue.toLocaleString('en-US'), lang)} {taka}</b></p>
        <p className={`profit ${profit >= 0 ? 'pos' : 'neg'}`}>{t.profit}: <b>{fmtNum(profit.toLocaleString('en-US'), lang)} {taka}</b></p>
        <div className="row action-row">
          <button className="ghost dark small-btn" onClick={() => {
            const sc: Scenario = { id: Date.now(), date: new Date().toISOString().slice(0, 10), land, costs: [...costs], yieldKg, sellPrice, profit };
            setScenarios((all) => { const next = [sc, ...all].slice(0, 20); saveJSON('ab-scenarios', next); return next; }); setMsg(t.savedMsg);
          }}>{t.saveScenario}</button>
          <button className="ghost dark small-btn" onClick={() => { setLand(33); setCosts([3000, 5000, 8000, 2000]); setYieldKg(800); setSellPrice(35); }}>{t.reset}</button>
          <button className="ghost dark small-btn" onClick={async () => setMsg(await copyText(`${t.costTitle}: ${t.totalCost} ${total} ${taka}, ${t.revenue} ${revenue} ${taka}, ${t.profit} ${profit} ${taka}. ${t.profitNote}`) ? t.copied : t.copyFailed)}>{t.copy}</button>
        </div>
        <h4>{t.scenarios}</h4>
        {scenarios.length === 0 ? <p>{t.noScenarios}</p> : (
          <ul className="history-list">{scenarios.map((sc) => (
            <li key={sc.id}><span>{fmtNum(sc.date, lang)} · {t.land}: {fmtNum(sc.land, lang)} · {t.profit}: {fmtNum(sc.profit.toLocaleString('en-US'), lang)} {taka}</span>
              <span className="row action-row">
                <button className="ghost dark small-btn" onClick={() => { setLand(sc.land); setCosts(sc.costs); setYieldKg(sc.yieldKg); setSellPrice(sc.sellPrice); }}>{t.restore}</button>
                <button className="mini-btn" onClick={() => { if (!confirm(lang === 'bn' ? 'এই হিসাবটি মুছবেন?' : 'Delete this scenario?')) return; setScenarios((all) => { const next = all.filter((e) => e.id !== sc.id); saveJSON('ab-scenarios', next); return next; }); }}>{t.remove}</button>
              </span></li>))}
          </ul>)}
        <small>{t.profitNote}</small></div></section>
  );
}

const DIVISION_BN: Record<string, string> = { Dhaka: 'ঢাকা', Chattogram: 'চট্টগ্রাম', Khulna: 'খুলনা', Rajshahi: 'রাজশাহী', Barishal: 'বরিশাল', Sylhet: 'সিলেট', Rangpur: 'রংপুর', Mymensingh: 'ময়মনসিংহ' };
function MorePage({ lang, district, setDistrict, lowData, go, favDistricts, toggleFavDistrict, goPlannerCrop, goMlWithWeather }: { lang: Lang; district: number; setDistrict: (n: number) => void; lowData: boolean; go: (p: Page) => void; favDistricts: string[]; toggleFavDistrict: (en: string) => void; goPlannerCrop: (i: number) => void; goMlWithWeather: (w: Weather, districtEn: string) => void }) {
  const [weather, setWeather] = useState<Weather | null>(null);
  const [weatherErr, setWeatherErr] = useState(false); const [refreshTick, setRefreshTick] = useState(0);
  const refresh = () => setRefreshTick((x) => x + 1);
  useEffect(() => {
    if (lowData) return;
    let alive = true; setWeatherErr(false); setWeather(null);
    const dd = DISTRICTS[district];
    const url = `https://api.open-meteo.com/v1/forecast?latitude=${dd.lat}&longitude=${dd.lon}&current=temperature_2m,relative_humidity_2m,precipitation&daily=temperature_2m_max,temperature_2m_min,precipitation_sum&timezone=Asia%2FDhaka&forecast_days=5`;
    fetch(url).then((r) => { if (!r.ok) throw new Error('bad'); return r.json(); }).then((j) => {
      if (!alive) return;
      setWeather({ temp: j.current.temperature_2m, humidity: j.current.relative_humidity_2m, rain: j.current.precipitation,
        days: j.daily.time.map((date: string, i: number) => ({ date, max: j.daily.temperature_2m_max[i], min: j.daily.temperature_2m_min[i], rain: j.daily.precipitation_sum[i] })),
        fetched: new Date().toLocaleTimeString(lang === 'bn' ? 'bn-BD' : 'en-GB') });
    }).catch(() => { if (alive) setWeatherErr(true); });
    return () => { alive = false; };
  }, [district, lowData, lang, refreshTick]);
  const t = T[lang]; const [layer, setLayer] = useState(0);
  const [query, setQuery] = useState(''); const [division, setDivision] = useState('all'); const [favOnly, setFavOnly] = useState(false);
  const [fertLand, setFertLand] = useState(33); const [rates, setRates] = useState([0.9, 0.45, 0.4]);
  const [irrLand, setIrrLand] = useState(33); const [depth, setDepth] = useState(50);
  const [phInput, setPhInput] = useState(6.5); const [msg, setMsg] = useState('');
  const [decimal, setDecimal] = useState(33); const [kgVal, setKgVal] = useState(40); const [bagSize, setBagSize] = useState(50);
  const scrollToId = (id: string) => document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  const layers = lang === 'bn' ? [
    ['উপরের মাটি', 'জৈব উপাদান ও পুষ্টি সবচেয়ে বেশি এখানে থাকে।'], ['মাঝের মাটি', 'শিকড় পানি ও খনিজ সংগ্রহ করে।'],
    ['নিচের স্তর', 'পানি ধরে রাখার ক্ষমতা এখান থেকে আসে।'], ['পাথুরে ভিত্তি', 'মাটির মূল ভিত্তি, ধীরে ধীরে খনিজ উপরে ওঠে।'],
  ] : [
    ['Topsoil', 'Most organic matter and nutrients are here.'], ['Subsoil', 'Roots collect water and minerals here.'],
    ['Parent material', 'Water-holding capacity comes from here.'], ['Bedrock', 'The foundation of the soil; minerals slowly rise from it.'],
  ];
  const d = DISTRICTS[district];
  const shownDistricts = DISTRICTS.map((x, i) => ({ x, i })).filter(({ x }) =>
    (division === 'all' || x.division === division) && (!favOnly || favDistricts.includes(x.en)) && (x.bn.includes(query) || x.en.toLowerCase().includes(query.toLowerCase())));
  const toolsText = () => `${t.fertCalc}: ${t.ureaRate.split(' (')[0]} ${(fertLand * rates[0]).toFixed(1)} ${t.kg}, ${t.tspRate.split(' (')[0]} ${(fertLand * rates[1]).toFixed(1)} ${t.kg}, ${t.mopRate.split(' (')[0]} ${(fertLand * rates[2]).toFixed(1)} ${t.kg}. ${t.waterLiters}: ${Math.round(irrLand * 40.47 * depth).toLocaleString('en-US')} ${t.liters}.`;
  const phMeaning = phInput < 5.5 ? t.phAcid : phInput < 6.5 ? t.phSlightAcid : phInput <= 7.5 ? t.phNeutral : t.phAlkaline;
  const seasonCrops = GUIDE.filter((g) => g.seasons.includes(seasonCode())).slice(0, 8);
  const speak = () => {
    const text = weather ? (lang === 'bn' ? `${d.bn} জেলায় বর্তমান মৌসুম ${seasonOf(lang)}। তাপমাত্রা ${weather.temp} ডিগ্রি, আর্দ্রতা ${weather.humidity} শতাংশ।`
      : `In ${d.en} district the current season is ${seasonOf(lang)}. Temperature ${weather.temp} degrees, humidity ${weather.humidity} percent.`) : seasonOf(lang);
    speakText(text, lang);
  };
  const lonMin = 88.0, lonMax = 92.7, latMin = 20.5, latMax = 26.7;
  const px = (lon: number) => ((lon - lonMin) / (lonMax - lonMin)) * 100;
  const py = (lat: number) => (1 - (lat - latMin) / (latMax - latMin)) * 100;
  return (
    <section className="section page reveal"><PageHeading text={t.moreTitle} lang={lang} lowData={lowData} /><p className="lead">{t.moreIntro}</p>
      <div className="cards tool-cards">
        {([['🗺️', t.toolDistrict, t.toolDistrictText, 'more-district'], ['🌱', t.toolSoil, t.toolSoilText, 'more-soil'],
          ['🧮', t.toolCalc, t.toolCalcText, 'more-tools'], ['🔁', t.toolConvert, t.toolConvertText, 'more-converter'],
          ['🗓️', t.toolSeason, t.toolSeasonText, 'more-season'], ['🍃', t.toolDisease, t.toolDiseaseText, 'more-disease']] as const).map(([icon, title, text, id]) => (
          <button key={id} className="card tool-card" onClick={() => scrollToId(id)}>
            <span className="card-icon chip-green">{icon}</span><strong>{title}</strong><span>{text}</span></button>))}
      </div>
      <div className="panel" id="more-season"><h3>🗓️ {t.seasonCalendarTitle}</h3>
        <div className="month-strip">
          {t.monthNames.split(',').map((m, i) => {
            const code: SeasonCode = i >= 10 || i <= 1 ? 'rabi' : i >= 2 && i <= 5 ? 'kharif1' : 'kharif2';
            return <span key={m} className={`month-cell ${code} ${i === new Date().getMonth() ? 'now' : ''}`}>
              <b>{m}</b><small>{t[code]}{i === new Date().getMonth() ? ` · ${t.nowMarker}` : ''}</small></span>;
          })}
        </div>
        <p className="season-note">{t.seasonNow}: <strong>{seasonOf(lang)}</strong> · {t.suitableNow}: {seasonCrops.map((g) => lang === 'bn' ? g.bn : g.en).join(', ')}</p>
      </div>
      <div className="panel" id="more-converter"><h3>🔁 {t.converterTitle}</h3><p className="lead small">{t.converterText}</p>
        <div className="compare-grid">
          <label className="field compact"><span>{t.bigha}</span><input type="number" min="0" step="0.01" value={+(decimal / 33).toFixed(4)} onChange={(e) => setDecimal(+e.target.value * 33)} /></label>
          <label className="field compact"><span>{t.decimal}</span><input type="number" min="0" step="0.01" value={decimal} onChange={(e) => setDecimal(+e.target.value)} /></label>
          <label className="field compact"><span>{t.acre}</span><input type="number" min="0" step="0.0001" value={+(decimal / 100).toFixed(4)} onChange={(e) => setDecimal(+e.target.value * 100)} /></label>
          <label className="field compact"><span>{t.kg}</span><input type="number" min="0" step="0.1" value={kgVal} onChange={(e) => setKgVal(+e.target.value)} /></label>
          <label className="field compact"><span>{t.maund}</span><input type="number" min="0" step="0.01" value={+(kgVal / 40).toFixed(4)} onChange={(e) => setKgVal(+e.target.value * 40)} /></label>
        </div>
        <p className="total">{fmtNum(decimal, lang)} {t.decimal} = {fmtNum((decimal / 33).toFixed(2), lang)} {t.bigha} = {fmtNum((decimal / 100).toFixed(3), lang)} {t.acre} · {fmtNum(kgVal, lang)} {t.kg} = {fmtNum((kgVal / 40).toFixed(2), lang)} {t.maund}</p>
      </div>
      <div className="panel" id="more-district"><PageHeading text={t.explorerTitle} lang={lang} lowData={lowData} level={3} prefix="🗺️ " /><p className="lead small">{t.explorerText}</p>
        <div className="filter-row">
          <input className="search" type="search" aria-label={t.searchDistrict} placeholder={t.searchDistrict} value={query} onChange={(e) => setQuery(e.target.value)} />
          <select className="division-select" aria-label={t.division} value={division} onChange={(e) => setDivision(e.target.value)}>
            <option value="all">{t.allDivisions}</option>
            {DIVISIONS.map((dv) => <option key={dv} value={dv}>{lang === 'bn' ? DIVISION_BN[dv] : dv} {t.division}</option>)}
          </select>
          <button className={`crop-chip ${favOnly ? 'selected' : ''}`} aria-pressed={favOnly} onClick={() => setFavOnly(!favOnly)}>★ {t.favoritesOnly} ({fmtNum(favDistricts.length, lang)})</button>
          {(query || division !== 'all' || favOnly) && <button className="ghost dark small-btn" onClick={() => { setQuery(''); setDivision('all'); setFavOnly(false); }}>{t.clearFilters}</button>}
        </div>
        <div className="explorer-grid">
          <div>
            <svg className="district-map" viewBox="0 0 100 100" role="img" aria-label={t.explorerTitle}>
              <rect x="1" y="1" width="98" height="98" rx="6" className="map-bg" />
              {DISTRICTS.map((x, i) => (
                <circle key={x.en} cx={px(x.lon)} cy={py(x.lat)} r={i === district ? 2.6 : 1.35} tabIndex={0} role="button"
                  aria-label={lang === 'bn' ? x.bn : x.en} aria-pressed={i === district}
                  className={`map-dot ${i === district ? 'selected' : ''}`} onClick={() => setDistrict(i)}
                  onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); setDistrict(i); } }}>
                  <title>{lang === 'bn' ? x.bn : x.en}</title></circle>))}
            </svg>
            <small>{t.mapNote}</small>
            {shownDistricts.length === 0 ? <div className="empty-state"><p>{t.noResults}</p>
              <button className="ghost dark small-btn" onClick={() => { setQuery(''); setDivision('all'); setFavOnly(false); }}>{t.clearFilters}</button></div> : (
            <div className="district-list">
              {shownDistricts.map(({ x, i }) => (
                <button key={x.en} className={`district-chip ${i === district ? 'selected' : ''}`} aria-pressed={i === district} onClick={() => setDistrict(i)}>{favDistricts.includes(x.en) ? '★ ' : ''}{lang === 'bn' ? x.bn : x.en}</button>))}
            </div>)}
          </div>
          <div>
            <h4>📍 {lang === 'bn' ? d.bn : d.en} · {lang === 'bn' ? DIVISION_BN[d.division] : d.division} {t.division}</h4>
            <p className="season">🗓️ {t.seasonNow}: <strong>{seasonOf(lang)}</strong></p>
            {SOIL_TEXTURE[d.en] && <div className="soil-texture"><h4>🟤 {t.soilTextureTitle}: {SOIL_TEXTURE[d.en].texture}</h4>
              <p>{t.sand} {fmtNum(SOIL_TEXTURE[d.en].sand, lang)}% · {t.silt} {fmtNum(SOIL_TEXTURE[d.en].silt, lang)}% · {t.clay} {fmtNum(SOIL_TEXTURE[d.en].clay, lang)}%</p>
              <small>{t.soilTextureNote}</small></div>}
            {SOIL_EXTRA[d.en] && <div className="soil-texture"><h4>🧪 {t.soilExtraTitleW2}</h4>
              <p>{t.soilPhW2b} {fmtNum(SOIL_EXTRA[d.en].ph.toFixed(2), lang)} · {t.soilSocW2} {fmtNum(SOIL_EXTRA[d.en].socPct.toFixed(2), lang)}% · {t.soilTotalNW2} {fmtNum(SOIL_EXTRA[d.en].nitrogenGkg.toFixed(2), lang)} g/kg</p>
              <small>{t.soilExtraNoteW2}</small></div>}
            {CLIMATE_NORMALS_2015_2024[d.en] && (() => { const c = CLIMATE_NORMALS_2015_2024[d.en][seasonCode()]; return <div className="soil-texture"><h4>🌦️ {t.climateTitleW2} · {seasonOf(lang)}</h4>
              <p>{t.temp} {fmtNum(c.tempMeanC.toFixed(1), lang)}° · {t.humidity} {fmtNum(c.humidityMeanPct.toFixed(0), lang)}% · {t.rain} {fmtNum(c.rainfallMm.toFixed(0), lang)} {lang === 'bn' ? 'মিমি' : 'mm'}</p>
              <small>{t.climateNoteW2b}</small></div>; })()}
            {weather ? (<><div className="wgrid dark">
              <span className="w-temp">{t.temp}<b>{fmtNum(weather.temp.toFixed(1), lang)}°</b></span>
              <span className="w-hum">{t.humidity}<b>{fmtNum(weather.humidity, lang)}%</b></span>
              <span className="w-rain">{t.rain}<b>{fmtNum(weather.rain, lang)} {lang === 'bn' ? 'মিমি' : 'mm'}</b></span></div>
              <h4>{t.forecast}</h4><ul className="forecast">
                {weather.days.map((day) => <li key={day.date}><span>{fmtNum(day.date, lang)}</span><span>{fmtNum(day.min.toFixed(0), lang)}° – {fmtNum(day.max.toFixed(0), lang)}°</span><span>{t.rain} {fmtNum(day.rain, lang)} {lang === 'bn' ? 'মিমি' : 'mm'}</span></li>)}
              </ul><small>{t.source}: Open-Meteo · {t.fetched}: {weather.fetched}</small></>)
            : <p>{lowData ? t.lowDataWeather : weatherErr ? t.weatherError : t.loading}</p>}
            <div className="row action-row">
              <button className="ghost dark small-btn" aria-pressed={favDistricts.includes(d.en)} onClick={() => toggleFavDistrict(d.en)}>{favDistricts.includes(d.en) ? '★ ' + t.favorited : '☆ ' + t.favorite}</button>
              <button className="ghost dark small-btn" onClick={refresh} disabled={lowData} title={lowData ? t.lowDataWeather : t.refresh}>↻ {t.refresh}</button>
              <button className="ghost dark small-btn" onClick={() => weather && goMlWithWeather(weather, d.en)} disabled={!weather} title={!weather ? t.noWeatherYet : undefined}>{t.useInMl}</button>
              <a className="ghost dark small-btn link-btn" href={`https://www.google.com/maps/search/${encodeURIComponent(d.en + ' district Bangladesh')}`} target="_blank" rel="noreferrer">{t.openMap}</a>
              <a className="ghost dark small-btn link-btn" href={`https://open-meteo.com/en/docs#latitude=${d.lat}&longitude=${d.lon}`} target="_blank" rel="noreferrer">{t.openWeatherSource}</a>
            </div>
            <h4>{t.suitableNow}</h4>
            <div className="crop-strip">{seasonCrops.map((g) => (
              <button key={g.en} className="crop-chip" onClick={() => goPlannerCrop(GUIDE.indexOf(g))}><span>{g.icon}</span>{lang === 'bn' ? g.bn : g.en}</button>))}
            </div>
            {!lowData && <div className="photo-strip" aria-hidden="true">
              <img src="images/hero-mustard.jpg" alt="" loading="lazy" decoding="async" /><img src="images/cabbage.jpg" alt="" loading="lazy" decoding="async" /><img src="images/market.jpg" alt="" loading="lazy" decoding="async" />
            </div>}
            <div className="row"><button className="primary" onClick={() => go('ml')}>{t.goMl}</button>
            <button className="ghost dark" onClick={() => go('planner')}>{t.goPlanner}</button></div>
            <div className="row"><button className="ghost dark" onClick={speak}>🔊 {t.voice}</button><span>{t.voiceText}</span></div>
          </div>
        </div></div>
      <div className="panel" id="more-soil"><h3>🌱 {t.soilTitle}</h3><p>{t.soilText}</p>
        <div className="soil-grid"><div className="soil-layers">
          {layers.map(([name], i) => <button key={name} className={`soil-layer l${i} ${i === layer ? 'active' : ''}`} aria-pressed={i === layer} onClick={() => setLayer(i)}>{name}</button>)}
        </div><div className="soil-info"><strong>{layers[layer][0]}</strong><p>{layers[layer][1]}</p>
          <div className="row action-row">
            <button className="ghost dark small-btn" onClick={() => setLayer((layer + layers.length - 1) % layers.length)}>‹ {t.prevLayer}</button>
            <button className="ghost dark small-btn" onClick={() => setLayer((layer + 1) % layers.length)}>{t.nextLayer} ›</button>
            <button className="ghost dark small-btn" onClick={async () => setMsg(await copyText(`${layers[layer][0]}: ${layers[layer][1]}`) ? t.copied : t.copyFailed)}>{t.copy}</button>
            <button className="ghost dark small-btn" onClick={() => speakText(`${layers[layer][0]}. ${layers[layer][1]}`, lang)}>🔊 {t.voice}</button>
          </div>
          <h4>{t.phCheck}</h4><p className="lead small">{t.phCheckText}</p>
          <label className="field compact"><span>{t.soilPhW2}</span>
            <input type="number" step="0.1" min="0" max="14" value={phInput} onChange={(e) => setPhInput(+e.target.value)} /></label>
          <input type="range" aria-label={t.soilPhW2} min="3" max="10" step="0.1" value={Math.min(10, Math.max(3, phInput || 3))} onChange={(e) => setPhInput(+e.target.value)} />
          <p className="season-note">{phMeaning}</p>
          {!lowData && <img src="images/soil-hands.jpg" alt="" className="soil-img" loading="lazy" decoding="async" />}</div></div>
        {msg && <p className="status-msg" role="status">{msg}</p>}</div>
      <div className="panel" id="more-tools"><h3>🧮 {t.toolsTitle}</h3>
        <div className="tools-grid">
          <div><h4>{t.fertCalc}</h4><p className="lead small">{t.fertCalcText}</p>
            <label className="field compact"><span>{t.land}</span><input type="number" min="1" value={fertLand} onChange={(e) => setFertLand(+e.target.value)} /></label>
            {[t.ureaRate, t.tspRate, t.mopRate].map((label, i) => (
              <label key={label} className="field compact"><span>{label}</span>
                <input type="number" min="0" step="0.05" value={rates[i]} onChange={(e) => setRates(rates.map((x, j) => (j === i ? +e.target.value : x)))} /></label>))}
            <ul className="calc-list">
              <li>{t.ureaRate.split(' (')[0]}: <b>{fmtNum((fertLand * rates[0]).toFixed(1), lang)} {t.kg}</b></li>
              <li>{t.tspRate.split(' (')[0]}: <b>{fmtNum((fertLand * rates[1]).toFixed(1), lang)} {t.kg}</b></li>
              <li>{t.mopRate.split(' (')[0]}: <b>{fmtNum((fertLand * rates[2]).toFixed(1), lang)} {t.kg}</b></li>
            </ul><small>{t.totalKg}</small>
            <h4>{t.bagCalc}</h4>
            <label className="field compact"><span>{t.bagSize}</span>
              <select value={bagSize} onChange={(e) => setBagSize(+e.target.value)}>
                <option value={50}>{fmtNum(50, lang)} {t.kg}</option><option value={25}>{fmtNum(25, lang)} {t.kg}</option><option value={10}>{fmtNum(10, lang)} {t.kg}</option>
              </select></label>
            <ul className="calc-list">
              {[t.ureaRate, t.tspRate, t.mopRate].map((label, i) => (
                <li key={label}>{label.split(' (')[0]}: <b>{fmtNum(bagSize > 0 ? Math.ceil((fertLand * rates[i]) / bagSize) : 0, lang)} {t.bagsNeeded}</b> ({fmtNum((fertLand * rates[i]).toFixed(1), lang)} {t.kg})</li>))}
            </ul></div>
          <div><h4>{t.irrCalc}</h4><p className="lead small">{t.irrText}</p>
            <label className="field compact"><span>{t.land}</span><input type="number" min="1" value={irrLand} onChange={(e) => setIrrLand(+e.target.value)} /></label>
            <label className="field compact"><span>{t.waterDepth}</span><input type="number" min="0" value={depth} onChange={(e) => setDepth(+e.target.value)} /></label>
            <p className="total">{t.waterLiters}: <b>{fmtNum(Math.round(irrLand * 40.47 * depth).toLocaleString('en-US'), lang)} {t.liters}</b></p></div>
        </div>
        <div className="row action-row">
          <button className="ghost dark small-btn" onClick={async () => setMsg(await copyText(toolsText()) ? t.copied : t.copyFailed)}>{t.copyTools}</button>
          <button className="ghost dark small-btn" onClick={() => speakText(toolsText(), lang)}>🔊 {t.voiceTools}</button>
          <button className="ghost dark small-btn" onClick={() => { setFertLand(33); setRates([0.9, 0.45, 0.4]); setIrrLand(33); setDepth(50); }}>{t.reset}</button>
        </div></div>
      <div id="more-disease"><DiseasePanel lang={lang} /><Phase2 lang={lang} /></div></section>
  );
}

interface LeafAnalysis { url: string; width: number; height: number; brightness: number; green: number; yellow: number; brown: number; }
function DiseasePanel({ lang }: { lang: Lang }) {
  const t = T[lang]; const [analysis, setAnalysis] = useState<LeafAnalysis | null>(null); const [error, setError] = useState('');
  const onFile = (file: File | undefined) => {
    setError('');
    if (!file) return;
    if (!file.type.startsWith('image/')) { setError(t.invalidImage); return; }
    if (file.size > 8 * 1024 * 1024) { setError(t.imageTooLarge); return; }
    const url = URL.createObjectURL(file); const img = new Image();
    img.onload = () => {
      const scale = Math.min(1, 140 / Math.max(img.naturalWidth, img.naturalHeight));
      const canvas = document.createElement('canvas');
      canvas.width = Math.max(1, Math.round(img.naturalWidth * scale)); canvas.height = Math.max(1, Math.round(img.naturalHeight * scale));
      const ctx = canvas.getContext('2d'); if (!ctx) { setError(t.invalidImage); return; }
      ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
      let data: Uint8ClampedArray;
      try { data = ctx.getImageData(0, 0, canvas.width, canvas.height).data; } catch { setError(t.invalidImage); return; }
      let bright = 0, green = 0, yellow = 0, brown = 0, count = 0;
      for (let i = 0; i < data.length; i += 16) {
        const r = data[i], g = data[i + 1], b = data[i + 2]; count++;
        bright += (r + g + b) / 3;
        if (g > r + 12 && g > b + 12) green++;
        else if (r > 150 && g > 120 && b < 130) yellow++;
        else if (r > 70 && r > g + 15 && g > b && r < 190) brown++;
      }
      setAnalysis((prev) => { if (prev) URL.revokeObjectURL(prev.url); return { url, width: img.naturalWidth, height: img.naturalHeight, brightness: Math.round(bright / count), green: Math.round((green / count) * 100), yellow: Math.round((yellow / count) * 100), brown: Math.round((brown / count) * 100) }; });
    };
    img.onerror = () => { URL.revokeObjectURL(url); setError(t.invalidImage); };
    img.src = url;
  };
  const quality = analysis ? (Math.min(analysis.width, analysis.height) < 500 ? t.qualitySmall : analysis.brightness < 55 ? t.qualityDark : analysis.brightness > 215 ? t.qualityBright : t.qualityGood) : '';
  return (
    <div className="panel"><h3>{t.disease}</h3>
      <p>{t.diseaseText}</p><p className="season-note">{t.notDiagnosis}. {t.leafNote}</p>
      <div className="row action-row">
        <label className="ghost dark file-label">{t.uploadLeaf}
          <input type="file" accept="image/*" className="file-input" onChange={(e) => onFile(e.target.files?.[0])} /></label>
        {analysis && <button className="ghost dark" onClick={() => { URL.revokeObjectURL(analysis.url); setAnalysis(null); }}>{t.removePhoto}</button>}
      </div>
      {error && <p className="warn red" role="alert">{error}</p>}
      {analysis && (<div className="leaf-grid">
        <img loading="lazy" decoding="async" src={analysis.url} alt={t.uploadLeaf} className="leaf-preview" />
        <div><h4>{t.imageQuality}</h4>
          <ul className="calc-list">
            <li>{t.dimensions}: <b>{fmtNum(analysis.width, lang)} × {fmtNum(analysis.height, lang)}</b></li>
            <li>{t.brightness}: <b>{fmtNum(analysis.brightness, lang)}/{fmtNum(255, lang)}</b></li>
            <li>{t.greenShare}: <b>{fmtNum(analysis.green, lang)}%</b></li>
            <li>{t.yellowShare}: <b>{fmtNum(analysis.yellow, lang)}%</b></li>
            <li>{t.brownShare}: <b>{fmtNum(analysis.brown, lang)}%</b></li>
          </ul><p className="season-note">{quality}</p></div>
      </div>)}
      <p>{t.futureModel}</p>
    </div>
  );
}
