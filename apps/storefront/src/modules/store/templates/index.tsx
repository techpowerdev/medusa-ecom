"use client"

import type { SearchClient } from "instantsearch.js"
import { Configure, InstantSearch } from "react-instantsearch"

import {
  PRODUCT_INDEX_NAME,
  searchClient,
  storeStateMapping,
} from "@lib/search-client"
import type { ActiveGroupBuyCampaign } from "@lib/util/home-campaigns"
import StoreHits from "@modules/store/components/store-hits"
import StoreRefinements from "@modules/store/components/store-refinements"
import StoreSearchBox from "@modules/store/components/store-search-box"

const PRODUCT_LIMIT = 12

const StoreTemplate = ({
  currencyCode,
  regionId,
  groupCampaigns,
}: {
  currencyCode: string
  regionId: string
  groupCampaigns?: ActiveGroupBuyCampaign[]
}) => {
  return (
    <div className="py-6 content-container" data-testid="category-container">
      <div className="mb-8 text-[30px] leading-[48px] font-semibold">
        <h1 className="text-3xl font-semibold tracking-tight" data-testid="store-page-title">สินค้าทั้งหมด</h1>
      </div>

      <div className="flex flex-col small:flex-row small:items-start">
        <InstantSearch
          indexName={PRODUCT_INDEX_NAME}
          searchClient={searchClient as unknown as SearchClient}
          // CORE-70 (spec 01 กฎข้อ 128b): `?q=` ↔ คำค้นของ index
          routing={{ stateMapping: storeStateMapping }}
          future={{ preserveSharedStateOnUnmount: true }}
        >
          <Configure hitsPerPage={PRODUCT_LIMIT} />
          <StoreRefinements currencyCode={currencyCode} />
          <div className="w-full min-w-0">
            <StoreSearchBox />
            <StoreHits
              hitsPerPage={PRODUCT_LIMIT}
              currencyCode={currencyCode}
              regionId={regionId}
              groupCampaigns={groupCampaigns}
            />
          </div>
        </InstantSearch>
      </div>
    </div>
  )
}

export default StoreTemplate
