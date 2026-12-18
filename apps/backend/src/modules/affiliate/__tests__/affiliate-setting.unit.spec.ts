import AffiliateModuleService from "../service"

// spec 12 AC-377 (กฎ 22): key ของ MedusaService ตรงชื่อ model AffiliateSetting → method ชื่อตาม entity
describe("AffiliateModuleService — AffiliateSetting", () => {
  it.each(["listAffiliateSettings", "updateAffiliateSettings", "createAffiliateSettings", "deleteAffiliateSettings"])(
    "has %s",
    (method) => {
      expect(typeof (AffiliateModuleService.prototype as unknown as Record<string, unknown>)[method]).toBe("function")
    }
  )
})
